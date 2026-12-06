// Fills the website tables with starter content the first time they are empty.
// Everything here can be edited or deleted from Dashboard → Website.
import {
  SiteSetting,
  SiteSlide,
  SiteService,
  SitePrice,
  SitePost,
} from "../Models/site/index.js";

const SETTINGS = {
  companyName: { fa: "سی تی پی غرب", ps: "غرب سي ټي پي", en: "Gharb CTP" },
  tagline: {
    fa: "پلیت‌های CTP دقیق، همان روز آماده",
    ps: "دقیق CTP پلیټونه، په همغه ورځ چمتو",
    en: "Sharp CTP plates, ready the same day",
  },
  heroText: {
    fa: "فایل خود را بفرستید؛ ما آن را بررسی، تفکیک رنگ و روی پلیت حرارتی چاپ می‌کنیم تا ماشین چاپ شما بدون توقف کار کند.",
    ps: "خپل فایل راولېږئ؛ موږ یې کتنه، د رنګونو جلا کول او په حرارتي پلیټ چاپ کوو، څو ستاسو د چاپ ماشین پرته له ځنډه کار وکړي.",
    en: "Send us your file. We check it, separate the colours and expose it onto thermal plates, so your press keeps running.",
  },
  aboutTitle: {
    fa: "چاپ‌خانه‌ها به ما اعتماد می‌کنند",
    ps: "چاپ‌خونې په موږ باور کوي",
    en: "Print houses rely on us",
  },
  about: {
    fa: "سی تی پی غرب در کوته سنگی کابل، پلیت‌های افست را با دستگاه CTP مستقیم از فایل دیجیتال تولید می‌کند. بدون فیلم و بدون حدس؛ هر نقطه همان جایی می‌نشیند که طراح خواسته است.\n\nتیم ما فایل‌ها را پیش از چاپ بررسی می‌کند، حاشیه و فونت‌ها را کنترل می‌کند و پلیت را برای اندازه ماشین شما آماده می‌سازد.",
    ps: "غرب سي ټي پي د کابل په کوټه سنګي کې د CTP ماشین په مرسته د افسټ پلیټونه مستقیم له ډیجیټل فایل څخه جوړوي. نه فلم، نه اټکل؛ هر ټکی هماغه ځای کېني چې ډیزاینر غوښتی وي.\n\nزموږ ټیم فایلونه له چاپ مخکې ګوري، څنډې او فونټونه کنټرولوي او پلیټ ستاسو د ماشین د اندازې لپاره چمتو کوي.",
    en: "Gharb CTP, in Kote Sangi, Kabul, makes offset plates straight from your digital file with computer-to-plate imaging. No film and no guesswork: every dot lands where the designer put it.\n\nWe check files before output, fix bleeds and fonts, and prepare each plate for the size of your press.",
  },
  address: {
    fa: "کوته سنگی، کابل، افغانستان",
    ps: "کوټه سنګي، کابل، افغانستان",
    en: "Kote Sangi, Kabul, Afghanistan",
  },
  hours: {
    fa: "شنبه تا پنجشنبه، ۸ صبح تا ۶ عصر",
    ps: "له شنبې تر پنجشنبې، سهار ۸ تر ماښام ۶",
    en: "Saturday to Thursday, 8 am to 6 pm",
  },
  phone: "078 730 0399",
  whatsapp: "",
  email: "info@gharbctp.com",
  mapEmbedUrl: "",
  facebook: "",
  instagram: "",
  telegram: "",
};

const SLIDES = [
  {
    title: SETTINGS.tagline,
    subtitle: SETTINGS.heroText,
    sortOrder: 1,
  },
  {
    title: {
      fa: "از فایل تا پلیت، بدون فیلم",
      ps: "له فایل تر پلیټ، پرته له فلم",
      en: "From file to plate, no film",
    },
    subtitle: {
      fa: "تصویربرداری مستقیم با لیزر یعنی نقطه‌های تیزتر، رجیستر دقیق‌تر و ضایعات کمتر کاغذ.",
      ps: "په لیزر مستقیم انځور اخیستل یعنې تېز ټکي، دقیق رجسټر او د کاغذ لږ ضایع کېدل.",
      en: "Direct laser imaging means sharper dots, tighter registration and less wasted paper.",
    },
    sortOrder: 2,
  },
];

const SERVICES = [
  {
    icon: "plate",
    title: { fa: "چاپ پلیت CTP", ps: "د CTP پلیټ چاپ", en: "CTP plate output" },
    description: {
      fa: "پلیت‌های حرارتی با وضوح بالا برای همه اندازه‌های رایج ماشین افست.",
      ps: "د افسټ ماشین د ټولو عامو اندازو لپاره لوړ وضاحت لرونکي حرارتي پلیټونه.",
      en: "High-resolution thermal plates for every common offset press size.",
    },
  },
  {
    icon: "check",
    title: { fa: "بررسی فایل پیش از چاپ", ps: "له چاپ مخکې د فایل کتنه", en: "Pre-press file check" },
    description: {
      fa: "حاشیه، فونت، وضوح تصویر و حالت رنگ را کنترل می‌کنیم تا اشتباه به پلیت نرسد.",
      ps: "څنډې، فونټونه، د انځور وضاحت او د رنګ حالت ګورو، څو تېروتنه پلیټ ته ونه رسېږي.",
      en: "We check bleeds, fonts, image resolution and colour mode so mistakes never reach the plate.",
    },
  },
  {
    icon: "layers",
    title: { fa: "تفکیک رنگ", ps: "د رنګونو جلا کول", en: "Colour separation" },
    description: {
      fa: "تفکیک CMYK و رنگ‌های اسپات با منحنی‌های تنظیم‌شده برای کاغذ شما.",
      ps: "د CMYK او سپاټ رنګونو جلا کول، ستاسو د کاغذ لپاره برابر شوي منحنیو سره.",
      en: "CMYK and spot-colour separations with curves tuned to your paper.",
    },
  },
  {
    icon: "grid",
    title: { fa: "چیدمان فرم چاپ", ps: "د چاپ فورم ترتیب", en: "Imposition" },
    description: {
      fa: "صفحه‌ها را روی پلیت می‌چینیم تا کاغذ کمتری مصرف شود و صحافی ساده‌تر باشد.",
      ps: "پاڼې په پلیټ داسې ترتیبوو چې لږ کاغذ ولګېږي او صحافي اسانه شي.",
      en: "We lay pages out on the plate to use less paper and make binding easier.",
    },
  },
  {
    icon: "clock",
    title: { fa: "تحویل همان روز", ps: "په همغه ورځ سپارل", en: "Same-day delivery" },
    description: {
      fa: "سفارش‌هایی که تا ظهر برسند، همان روز آماده تحویل هستند.",
      ps: "هغه فرمایشونه چې تر غرمې راورسېږي، په همغه ورځ سپارل کېږي.",
      en: "Orders received by noon are ready to collect the same day.",
    },
  },
];

const PRICES = [
  [1030, 820],
  [1030, 770],
  [745, 605],
  [724, 615],
  [650, 550],
  [645, 510],
  [510, 400],
  [450, 370],
  [450, 370, { fa: "سوراخ‌دار", ps: "سوري لرونکی", en: "Pre-punched" }],
];

const PER_PLATE = { fa: "هر پلیت", ps: "هر پلیټ", en: "per plate" };

const WELCOME_POST = {
  slug: "welcome",
  title: {
    fa: "چطور فایل خود را برای پلیت آماده کنید",
    ps: "خپل فایل د پلیټ لپاره څنګه چمتو کړئ",
    en: "How to prepare your file for plate output",
  },
  excerpt: {
    fa: "چهار نکته ساده که از دوباره‌کاری و هزینه اضافه جلوگیری می‌کند.",
    ps: "څلور ساده ټکي چې له بیا کار او اضافي لګښت څخه مو ژغوري.",
    en: "Four simple checks that save you reprints and extra cost.",
  },
  body: {
    fa: "۱. حاشیه برش (بلید) را دست‌کم ۳ میلی‌متر بگذارید.\n۲. همه فونت‌ها را به منحنی تبدیل کنید یا همراه فایل بفرستید.\n۳. تصاویر را با وضوح ۳۰۰ dpi و حالت رنگ CMYK ذخیره کنید.\n۴. اندازه ماشین چاپ و تعداد رنگ‌ها را هنگام سفارش بگویید.\n\nاگر مطمئن نیستید، فایل را بفرستید؛ پیش از چاپ پلیت آن را بررسی می‌کنیم.",
    ps: "۱. د پرې کولو څنډه (بلېډ) لږ تر لږه ۳ ملي‌متره پرېږدئ.\n۲. ټول فونټونه منحني ته واړوئ یا یې له فایل سره ولېږئ.\n۳. انځورونه په ۳۰۰ dpi وضاحت او CMYK حالت کې خوندي کړئ.\n۴. د فرمایش پر وخت د چاپ ماشین اندازه او د رنګونو شمېر ووایاست.\n\nکه ډاډه نه یاست، فایل راولېږئ؛ له پلیټ چاپ مخکې یې ګورو.",
    en: "1. Leave at least 3 mm of bleed.\n2. Convert all fonts to outlines, or send them with the file.\n3. Save images at 300 dpi in CMYK.\n4. Tell us your press size and number of colours when you order.\n\nNot sure? Send the file anyway. We check it before any plate is made.",
  },
};

// Contact details filled in only where the setting is still blank,
// so values already edited in the dashboard are never overwritten.
const CONTACT_DEFAULTS = ["phone", "email"];

export default async function seedSite() {
  try {
    if ((await SiteSetting.count()) === 0) {
      await SiteSetting.bulkCreate(Object.entries(SETTINGS).map(([key, value]) => ({ key, value })));
    } else {
      for (const key of CONTACT_DEFAULTS) {
        const [row] = await SiteSetting.findOrCreate({ where: { key }, defaults: { key, value: SETTINGS[key] } });
        if (!row.value) {
          row.value = SETTINGS[key];
          await row.save();
        }
      }
    }
    if ((await SiteSlide.count()) === 0) await SiteSlide.bulkCreate(SLIDES);
    if ((await SiteService.count()) === 0) {
      await SiteService.bulkCreate(SERVICES.map((s, i) => ({ ...s, sortOrder: i + 1 })));
    }
    if ((await SitePrice.count()) === 0) {
      await SitePrice.bulkCreate(
        PRICES.map(([w, h, note], i) => ({
          name: {},
          widthMm: w,
          heightMm: h,
          price: null,
          unit: PER_PLATE,
          note: note || {},
          sortOrder: i + 1,
        }))
      );
    }
    if ((await SitePost.count()) === 0) {
      await SitePost.create({ ...WELCOME_POST, publishedAt: new Date() });
    }
  } catch (error) {
    console.error("⚠️  Could not seed website content:", error.message);
  }
}
