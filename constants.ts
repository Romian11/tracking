import { Category } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_income', name: 'Income', icon: '💰', color: '#10b981' },
  { id: 'cat_savings', name: 'Savings', icon: '🏦', color: '#0d9488' },
  { id: 'cat_self', name: 'Self Care', icon: '🧴', color: '#6366f1' },
  { id: 'cat_family', name: 'Family', icon: '👨‍👩‍👧‍👦', color: '#a855f7' },

  { id: 'cat_cafe', name: 'Cafe', icon: '☕', color: '#b45309' },
  { id: 'cat_street_food', name: 'Street Food', icon: '🌮', color: '#f97316' },
  { id: 'cat_food_delivery', name: 'Swiggy / Zomato', icon: '🛵', color: '#fb7185' },
  { id: 'cat_groceries', name: 'Groceries', icon: '🛒', color: '#22c55e' },

  { id: 'cat_transport', name: 'Transport', icon: '🚗', color: '#3b82f6' },
  { id: 'cat_rent', name: 'Rent', icon: '🏠', color: '#8b5cf6' },
  { id: 'cat_shopping', name: 'Shopping', icon: '🛍️', color: '#ec4899' },

  { id: 'cat_bills', name: 'Bills', icon: '📄', color: '#2563eb' },
  { id: 'cat_wifi', name: 'Wi-Fi', icon: '📶', color: '#2563eb' },
  { id: 'cat_phone', name: 'Phone Recharge', icon: '📱', color: '#06b6d4' },
  { id: 'cat_electricity', name: 'Electricity', icon: '⚡', color: '#f59e0b' },
  { id: 'cat_water', name: 'Water Bill', icon: '🚰', color: '#0ea5e9' },
  { id: 'cat_gas', name: 'Gas Bill', icon: '🔥', color: '#f97316' },

  { id: 'cat_finance', name: 'Finance', icon: '🏛️', color: '#6366f1' },
  { id: 'cat_subscriptions', name: 'Subscriptions', icon: '📺', color: '#14b8a6' },
  { id: 'cat_movies', name: 'Movies', icon: '🎬', color: '#d946ef' },
  { id: 'cat_entertainment', name: 'Entertainment', icon: '🎉', color: '#a855f7' },
  { id: 'cat_gifts', name: 'Gifts', icon: '🎁', color: '#e11d48' },
  { id: 'cat_others', name: 'Others', icon: '📦', color: '#64748b' },
];

export const UNCATEGORIZED_ID = 'uncategorized';

export const GLOBAL_KEYWORD_RULES = {
  cat_self:['self transfer','to self','own account','personal','my account','self a/c','salon','spa','barber','haircut','gym','fitness','urban company','apollo pharmacy','1mg','netmeds','pharmacy','chemist'],
  cat_finance:['lic','life insurance','insurance','insurance premium','policy','mutual fund','mf','investment','sip','equity investment','stocks','equity','brokerage','demat','ppf','nps','epf','provident fund','pf','groww','zerodha','upstox','angel one','kuvera','indmoney','coin','icici groww autopay','income tax','gst','gst payment','tds','emi payment','loan payment','loan disbursement','home loan','car loan','education loan','autopay execution','mandate payment','processing fee','late fee','penalty','charges','credit card','debit card','bank charges'],
  cat_income:['salary','payroll','stipend','pension','bonus','incentive','gratuity','refund','reversed','reversal','chargeback','cashback','reward','rewards','points credited','interest credited','interest paid','dividend','divident','credited to your account','cr amount','income'],
  cat_cafe:['restaurant','restaur','restro','dhaba','hotel','bistro','canteen','mess','tiffin','food','eat','dine','meal','lunch','dinner','breakfast','dosa','burger','burger king','pizza','pizza hut','domino','lapino','la pinoz','kfc','mcd','mcdonald','subway','sagar ratna','barbeque nation','biryani by kilo','theobroma','naturals','haldiram','bikaner','bakery','bake','cake','pastry','sweet','sweets','mithai','starbucks','ccd','barista','dunkin','blue tokai','third wave','chaayos','tea','coffee','cafe','juice'],
  cat_street_food:['chaat','momo','wow momo','golgappa','pani puri','samosa','kachori','shawarma','roll','kulfi','ice cream'],
  cat_food_delivery:['zomato','swiggy','eatclub','box8','fasos','behrouz','instamart'],
  cat_groceries:['zepto','blinkit','bigbasket','dmart','reliance','reliance smart','jiomart',"nature's basket",'easyday','more','spencer','supermarket','mart','store'],
  cat_family:['family','wife','husband','son','daughter','mom','dad','mother','father','parents','papa','mummy','wedding','marriage','anniversary'],
  cat_transport:['uber','ola','rapido','rickshaw','cab','taxi','bus','volvo','ksrtc','tsrtc','bm tc','mtc','irctc','railway','train','metro','metro card','dmrc','indigo','air india','akasa','vistara','spicejet','airway','airport','petrol','diesel','fuel','shell','hpcl','bpcl','iocl','parking','park+','fastag','toll','yulu','service station','garage','workshop'],
  cat_shopping:['zudio','pantaloons','lifestyle','shoppers','max','zara','hm','h&m','westside','trends','amazon','flipkart','myntra','ajio','meesho','snapdeal','croma','reliance digital','poorvika','sangeetha','apple','samsung','oneplus','mi store','vijay sales','ikea','home centre','pepperfry','saree','sarees','clothing','fashion','apparel','mall'],
  cat_wifi:['broadband','fiber','wifi','act fibernet','jio fiber'],
  cat_phone:['airtel','jio','vodafone','idea','vi','bsnl','recharge'],
  cat_electricity:['electricity','power','bescom','hescom','gescom','tneb'],
  cat_water:['water','bwssb','jal board'],
  cat_gas:['gas','lpg','indane','bharat gas','hp gas'],
  cat_subscriptions:['netflix','amazon prime','prime','hotstar','spotify','youtube premium','chatgpt','claude','gemini','perplexity','github copilot','udemy','youtuegoogle'],
  cat_movies:['pvr','inox','cinepolis','bookmyshow','bms','carnival cinema','movie','cinema','theatre'],
  cat_entertainment:['playstation plus','ps plus','ps+','playstation network','steam','epic games','riot games','ubisoft','playstation','xbox','xbox game pass','nintendo','game','gaming','timezone','smaaash','amoeba','playzone','bowling','snooker','billiards','paintball','laser tag','go kart','karting','insider','paytm insider','event','concert','festival','show','club','resort','amusement','water park','theme park','funzone','escape room'],
  cat_gifts:['gift','gifts','flowers','gift card','fnp','fern n petals'],
  cat_savings:['saving','savings','retirement','wealth','future fund','emergency fund','fd','fixed deposit','recurring deposit','rd'],
};
