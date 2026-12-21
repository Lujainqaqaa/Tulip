using System.Globalization;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Nop.Core.Domain.Payments;
using Nop.Services.Configuration;
using Nop.Services.Orders;
using Nop.Services.Security;
using Nop.Web.Framework;
using Nop.Web.Framework.Controllers;
using Nop.Web.Framework.Mvc.Filters;

namespace Nop.Plugin.Payments.PayTabs;

[AuthorizeAdmin, Area(AreaNames.ADMIN), AutoValidateAntiforgeryToken]

public class TulipPayTabsController(PayTabsSettings config, ISettingService settings, IEncryptionService encryption) : BasePaymentController
{
    [CheckPermission(StandardPermission.Configuration.MANAGE_PAYMENT_METHODS)]
    [HttpGet]
    public IActionResult Configure() => View("~/Plugins/Payments.PayTabs/Views/Configure.cshtml", config);

    [CheckPermission(StandardPermission.Configuration.MANAGE_PAYMENT_METHODS)]
    [HttpPost]
    public async Task<IActionResult> Configure(int profileId, string serverKey, string storeUrl)
    {
        if (profileId <= 0 || !Uri.TryCreate(storeUrl, UriKind.Absolute, out var url) || url.Scheme != "https"
            || url.UserInfo != "" || url.Query != "" || url.Fragment != "" ||
            ((profileId != config.ProfileId || !config.Ready()) && string.IsNullOrWhiteSpace(serverKey)))
            return BadRequest("Enter a valid profile ID, server key and HTTPS store URL.");
        config.ProfileId = profileId;
        config.StoreUrl = url.AbsoluteUri.TrimEnd('/');
        if (!string.IsNullOrWhiteSpace(serverKey))
            config.ProtectedKey = encryption.EncryptText(serverKey.Trim());
        await settings.SaveSettingAsync(config);
        return RedirectToAction(nameof(Configure));
    }
}

[IgnoreAntiforgeryToken]
public class PayTabsResponseController(PayTabsSettings config, IEncryptionService encryption,
    IOrderService orders, IOrderProcessingService processing) : Controller
{
    private static readonly SemaphoreSlim Gate = new(1,1);

    [HttpPost("paytabs/callback/{id:guid}")]
    public Task<IActionResult> Callback(Guid id) => VerifyAsync(id, true);

    [HttpPost("paytabs/return/{id:guid}")]
    [HttpGet("paytabs/return/{id:guid}")]
    public Task<IActionResult> Return(Guid id) => VerifyAsync(id, false);

    private async Task<IActionResult> VerifyAsync(Guid id, bool callback)
    {
        if (!config.Ready()) return StatusCode(503, "PayTabs is not configured.");
        var order = await orders.GetOrderByGuidAsync(id);
        if (order == null || order.Deleted || order.PaymentMethodSystemName != PayTabsProcessor.Method ||
            string.IsNullOrEmpty(order.AuthorizationTransactionId)) return NotFound("Unknown payment.");
        if (order.PaymentStatus != PaymentStatus.Paid)
        {
            // Never trust browser or callback amounts and statuses. Query the stored reference directly.
            var reference = order.AuthorizationTransactionId;
            JsonElement data;
            try
            {
                data = await config.SendAsync("query", new { profile_id = config.ProfileId, tran_ref = reference }, encryption);
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
            {
                return StatusCode(503, "Payment verification unavailable. Check your order before retrying.");
            }
            string Field(string key) => data.TryGetProperty(key, out var value) ? value.ToString() : "";
            if (Field("tran_ref") != reference || Field("cart_id") != id.ToString("N") ||
                !Field("tran_type").Equals("sale", StringComparison.OrdinalIgnoreCase) ||
                Field("cart_currency") != "JOD" || order.CustomerCurrencyCode != "JOD" ||
                !decimal.TryParse(Field("cart_amount"), NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var amount)
                || amount != Math.Round(order.OrderTotal * order.CurrencyRate, 3) ||
                !data.TryGetProperty("payment_result", out var result) || !result.TryGetProperty("response_status", out var status)
                || status.ToString() != "A")
                return BadRequest("Payment not confirmed. Please check your order status.");
            await Gate.WaitAsync();
            try
            {
                order = await orders.GetOrderByGuidAsync(id);
                if (order.PaymentStatus != PaymentStatus.Paid)
                {
                    if (!processing.CanMarkOrderAsPaid(order) || order.AuthorizationTransactionId != reference) return Conflict();
                    order.CaptureTransactionId = reference;
                    await processing.MarkOrderAsPaidAsync(order);
                }
            }
            finally { Gate.Release(); }
        }
        return callback ? Ok() : LocalRedirect("~/checkout/completed/" + order.Id);
    }
}


