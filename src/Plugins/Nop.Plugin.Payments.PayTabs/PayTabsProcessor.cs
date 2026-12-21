using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Nop.Core;
using Nop.Core.Configuration;
using Nop.Core.Domain.Directory;
using Nop.Core.Domain.Orders;
using Nop.Core.Domain.Payments;
using Nop.Services.Configuration;
using Nop.Services.Directory;
using Nop.Services.Helpers;
using Nop.Services.Payments;
using Nop.Services.Plugins;
using Nop.Services.Security;

namespace Nop.Plugin.Payments.PayTabs;

public class PayTabsSettings : ISettings
{
    public int ProfileId { get; set; }
    public string ProtectedKey { get; set; }
    public string StoreUrl { get; set; }
    public bool Ready() => ProfileId > 0 && !string.IsNullOrEmpty(ProtectedKey) && !string.IsNullOrEmpty(StoreUrl);

    public async Task<JsonElement> SendAsync(string operation, object payload, IEncryptionService encryption)
    {
        using var client = new HttpClient(new HttpClientHandler { AllowAutoRedirect = false }) { Timeout = TimeSpan.FromSeconds(25) };
        client.DefaultRequestHeaders.TryAddWithoutValidation("authorization", encryption.DecryptText(ProtectedKey));
        using var response = await client.PostAsJsonAsync("https://secure-jordan.paytabs.com/payment/" + operation, payload);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }
}

public class PayTabsProcessor(PayTabsSettings config, IEncryptionService encryption, IHttpContextAccessor context,
    IWorkContext work, ICurrencyService currencies, CurrencySettings currencySettings, IWebHelper web,
    PaymentSettings paymentSettings, ISettingService settings) : BasePlugin, IPaymentMethod
{
    public const string Method = "Payments.PayTabs";
    public override string GetConfigurationPageUrl() => web.GetStoreLocation() + "Admin/TulipPayTabs/Configure";

    public override async Task InstallAsync()
    {
        if (!paymentSettings.ActivePaymentMethodSystemNames.Contains(Method))
        {
            paymentSettings.ActivePaymentMethodSystemNames.Add(Method);
            await settings.SaveSettingAsync(paymentSettings);
        }
        await base.InstallAsync();
    }

    public async Task<bool> HidePaymentMethodAsync(IList<ShoppingCartItem> cart) =>
        !config.Ready() || (await work.GetWorkingCurrencyAsync()).CurrencyCode != "JOD";

    public async Task<ProcessPaymentResult> ProcessPaymentAsync(ProcessPaymentRequest request)
    {
        var result = new ProcessPaymentResult();
        var currency = await work.GetWorkingCurrencyAsync();
        var primary = await currencies.GetCurrencyByIdAsync(currencySettings.PrimaryStoreCurrencyId);
        if (config.Ready() && currency.CurrencyCode == "JOD" && primary.Rate > 0)
        {
            var id = request.OrderGuid.ToString("N");
            var payload = new Dictionary<string, object> {
                ["profile_id"] = config.ProfileId, ["tran_type"] = "sale", ["tran_class"] = "ecom",
                ["cart_id"] = id, ["cart_description"] = "Tulip flowers",
                ["cart_currency"] = "JOD", ["cart_amount"] = Math.Round(request.OrderTotal * (currency.Rate / primary.Rate), 3),
                ["return"] = config.StoreUrl + "/paytabs/return/" + id
            };
            if (!new Uri(config.StoreUrl).IsLoopback)
                payload["callback"] = config.StoreUrl + "/paytabs/callback/" + id;
            try
            {
                var data = await config.SendAsync("request", payload, encryption);
                if (data.TryGetProperty("tran_ref", out var reference) && !string.IsNullOrWhiteSpace(reference.GetString()) &&
                    data.TryGetProperty("redirect_url", out var redirect) && Uri.TryCreate(redirect.GetString(), UriKind.Absolute, out var url)
                    && url.Scheme == "https" && url.Host == "secure-jordan.paytabs.com")
                {
                    result.AuthorizationTransactionId = reference.GetString();
                    result.AuthorizationTransactionResult = url.AbsoluteUri;
                    return result;
                }
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException) { }
        }
        result.AddError("PayTabs could not start payment. Please try again or select another method.");
        return result;
    }

    public Task PostProcessPaymentAsync(PostProcessPaymentRequest request)
    {
        context.HttpContext.Response.Redirect(request.Order.AuthorizationTransactionResult);
        return Task.CompletedTask;
    }
    public Task<decimal> GetAdditionalHandlingFeeAsync(IList<ShoppingCartItem> cart) => Task.FromResult(0m);
    public Task<bool> CanRePostProcessPaymentAsync(Order order) => Task.FromResult(false);
    public Task<IList<string>> ValidatePaymentFormAsync(IFormCollection form) => Task.FromResult<IList<string>>([]);
    public Task<ProcessPaymentRequest> GetPaymentInfoAsync(IFormCollection form) => Task.FromResult(new ProcessPaymentRequest());
    public Task<string> GetPaymentMethodDescriptionAsync() => Task.FromResult("Pay securely by card with PayTabs Jordan.");
    public Type GetPublicViewComponent() => null;
    public bool SupportCapture => false;
    public bool SupportPartiallyRefund => false;
    public bool SupportRefund => false;
    public bool SupportVoid => false;
    public RecurringPaymentType RecurringPaymentType => RecurringPaymentType.NotSupported;
    public PaymentMethodType PaymentMethodType => PaymentMethodType.Redirection;
    public bool SkipPaymentInfo => true;
    public Task<CapturePaymentResult> CaptureAsync(CapturePaymentRequest request) => throw new NotSupportedException();
    public Task<RefundPaymentResult> RefundAsync(RefundPaymentRequest request) => throw new NotSupportedException();
    public Task<VoidPaymentResult> VoidAsync(VoidPaymentRequest request) => throw new NotSupportedException();
    public Task<ProcessPaymentResult> ProcessRecurringPaymentAsync(ProcessPaymentRequest request) => throw new NotSupportedException();
    public Task<CancelRecurringPaymentResult> CancelRecurringPaymentAsync(CancelRecurringPaymentRequest request) => throw new NotSupportedException();
}
