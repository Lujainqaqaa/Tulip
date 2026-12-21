import fs from "node:fs/promises";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const OUT = "output/Tulip_Flower_Shop_Presentation.pptx";
const DRAFT = ".presentation-draft";
const W = 1280, H = 720;
const red = "#D71920", deep = "#1E1B1B", cream = "#FFF9F5", gold = "#D7A842", muted = "#6E625F";
const font = "Arial";

function box(slide, {x,y,w,h,fill="none",line="none",radius=0}) {
  return slide.shapes.add({geometry: radius ? "roundRect" : "rect", position:{left:x,top:y,width:w,height:h}, fill, line:{style:"solid",fill:line,width:line==="none"?0:1}});
}
function text(slide, value, x,y,w,h, size=18, color=deep, bold=false, opts={}) {
  const s = slide.shapes.add({geometry:"textbox", position:{left:x,top:y,width:w,height:h}, fill:"none", line:{style:"solid",fill:"none",width:0}});
  s.text = value;
  s.text.style = {fontSize:`${size}pt`, color, bold, fontFamily:font, ...(opts.italic?{italic:true}:{}), ...(opts.align?{align:opts.align}:{}), ...(opts.valign?{verticalAlignment:opts.valign}:{})};
  return s;
}
function line(slide,x1,y1,x2,y2,color=red,width=2){ const left=Math.min(x1,x2), top=Math.min(y1,y2); return slide.shapes.add({geometry:"line",position:{left,top,width:Math.abs(x2-x1),height:Math.abs(y2-y1)},line:{style:"solid",fill:color,width}}); }
function footer(slide,n){ text(slide,`TULIP  /  FLOWER & GIFT SHOP`,64,678,360,18,10,muted,true); text(slide,`${n} / 5`,1170,678,45,18,10,muted,false,{align:"right"}); }
function title(slide,kicker,heading,sub,n,dark=false){
  if(dark) slide.background.fill=deep; else slide.background.fill=cream;
  text(slide,kicker.toUpperCase(),64,42,340,18,10,dark?gold:red,true);
  text(slide,heading,64,74,1110,58,32,dark?"#FFFFFF":deep,true);
  text(slide,sub,64,138,1060,34,16,dark?"#F7EDEA":muted,false);
  footer(slide,n);
}

async function main(){
  await fs.mkdir(DRAFT,{recursive:true}); await fs.mkdir("output",{recursive:true});
  const p=Presentation.create({slideSize:{width:W,height:H}});
  { const s=p.slides.add(); s.background.fill=deep; box(s,{x:0,y:0,w:460,h:H,fill:red}); text(s,"✦",92,76,50,50,34,"#FFFFFF",false); line(s,118,150,118,525,"#FFFFFF",3); line(s,118,250,58,190,"#FFFFFF",2); line(s,118,330,178,265,"#FFFFFF",2); text(s,"TULIP",570,180,560,90,54,"#FFFFFF",true); text(s,"Flower & Gift Shop",575,275,540,45,26,gold,true); text(s,"An AI-powered shopping experience for flowers, gifts, and special occasions",575,360,500,70,20,"#F7EDEA",false); text(s,"Project presentation  |  nopCommerce",575,500,430,26,14,"#F7EDEA",false); text(s,"01",64,650,80,30,16,"#FFFFFF",true); }
  { const s=p.slides.add(); title(s,"01 / The idea","A flower shop built around moments","Tulip combines curated flowers, gifts, event arrangements, and an AI assistant in one online store.",2); box(s,{x:64,y:220,w:350,h:300,fill:"#FFFFFF",line:"#E7D7D1",radius:18}); text(s,"The customer need",92,250,260,28,18,red,true); text(s,"Choosing the right bouquet can be difficult when the occasion, budget, color, and delivery needs are different for every customer.",92,300,275,120,19,deep,false); box(s,{x:465,y:220,w:350,h:300,fill:"#FFFFFF",line:"#E7D7D1",radius:18}); text(s,"The Tulip answer",493,250,260,28,18,red,true); text(s,"A focused catalog with occasion-led categories, flexible products, checkout, discounts, and personalized guidance.",493,300,275,120,19,deep,false); box(s,{x:866,y:220,w:350,h:300,fill:red,line:red,radius:18}); text(s,"The promise",894,250,260,28,18,"#FFFFFF",true); text(s,"Make every purchase feel personal, simple, and ready for the moment it celebrates.",894,300,275,120,21,"#FFFFFF",false); }
  { const s=p.slides.add(); title(s,"02 / Product and experience","The store is organized around intent","Customers can browse by category or occasion, then use the assistant to narrow the choice.",3); const cols=[["4","core categories","Flower & Chocolate Boxes\nTulips\nMixed Bouquets\nWeddings & Events"],["60","catalog products","15 products per category\nwith prices, descriptions, and availability"],["AI","shopping assistant","Arabic and English answers\nrecommendations by occasion, budget, and color"]]; cols.forEach((c,i)=>{const x=64+i*400; box(s,{x,y:240,w:350,h:250,fill:i===2?red:"#FFFFFF",line:i===2?red:"#E7D7D1",radius:18}); text(s,c[0],x+28,268,120,52,36,i===2?"#FFFFFF":red,true); text(s,c[1],x+28,330,280,28,17,i===2?"#FFFFFF":deep,true); text(s,c[2],x+28,378,285,85,16,i===2?"#FFF3EE":muted,false);}); text(s,"Examples of customer questions",64,555,300,24,15,red,true); text(s,"“Suggest a birthday bouquet under 30 JD”   ·   “How many products are available?”   ·   “What sold most this month?”",64,590,1080,28,16,deep,false); }
  { const s=p.slides.add(); title(s,"03 / Business model","Tulip turns occasions into repeatable revenue","A focused catalog supports one-time purchases, event orders, and recurring relationships.",4); const cells=[["CUSTOMERS","Gift buyers\nCouples and families\nWedding and event clients"],["VALUE","Fast occasion discovery\nPersonalized recommendations\nFlowers + gifts in one order"],["CHANNELS","Responsive website\nAI chat assistant\nSocial and seasonal campaigns"],["REVENUE","Bouquet and gift sales\nEvent arrangements\nSubscriptions and promotions"],["OPERATIONS","Product catalog and inventory\nDelivery and pickup\nPayment, cart, and checkout"],["KEY METRICS","Orders and conversion\nAverage order value\nRepeat purchase and top sellers"]]; cells.forEach((c,i)=>{const col=i%3,row=Math.floor(i/3); const x=64+col*392,y=220+row*190; box(s,{x,y,w:350,h:150,fill:i===3?red:"#FFFFFF",line:i===3?red:"#E7D7D1",radius:14}); text(s,c[0],x+22,y+20,300,20,11,i===3?"#FFFFFF":red,true); text(s,c[1],x+22,y+54,300,70,16,i===3?"#FFF3EE":deep,false);}); }
  { const s=p.slides.add(); title(s,"04 / AI feature","The assistant turns store data into useful answers","It is designed as a customer-support agent grounded in the store’s live catalog and order data.",5); box(s,{x:64,y:220,w:540,h:350,fill:red,line:red,radius:20}); text(s,"AI SHOPPING ASSISTANT",96,250,420,24,12,"#FFFFFF",true); text(s,"Friendly, professional,\nand bilingual",96,300,420,80,30,"#FFFFFF",true); text(s,"Answers in Arabic and English, with a clear path from question to product, cart, and checkout.",96,420,410,70,18,"#FFF3EE",false); box(s,{x:650,y:220,w:566,h:350,fill:"#FFFFFF",line:"#E7D7D1",radius:20}); const qs=["Price, description, and availability","Category and product counts","Occasion-based bouquet suggestions","Shipping, payment, discounts, and orders","Monthly best sellers from paid orders"]; qs.forEach((q,i)=>{text(s,"✓",682,258+i*54,24,24,18,red,true);text(s,q,718,258+i*54,440,24,17,deep,false);}); text(s,"Grounding rule",682,510,150,22,12,red,true); text(s,"The assistant reports what the store knows and says when a metric has no data.",824,510,350,40,13,muted,false); }
  const pptx=await PresentationFile.exportPptx(p); await pptx.save(OUT); console.log(OUT);
}
main().catch(e=>{console.error(e);process.exitCode=1});
