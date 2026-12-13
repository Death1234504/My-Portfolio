export const locales = ["ar", "en", "fr"] as const;
export type Locale = (typeof locales)[number];

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

type Messages = {
  announcement: string;
  search: string;
  collections: string;
  newArrivals: string;
  account: string;
  cart: string;
  heroEyebrow: string;
  heroTitle: string;
  heroBody: string;
  explore: string;
  allProducts: string;
  emptyTitle: string;
  emptyBody: string;
  admin: string;
  addFirstProduct: string;
  currency: string;
  checkout: string;
  subtotal: string;
  remove: string;
  continueShopping: string;
  setupTitle: string;
  setupBody: string;
  storeName: string;
  logoUrl: string;
  defaultLanguage: string;
  currencyLabel: string;
  ownerName: string;
  email: string;
  password: string;
  setupButton: string;
  setupError: string;
  loginTitle: string;
  loginButton: string;
  backToStore: string;
  dashboard: string;
  products: string;
  orders: string;
  customers: string;
  productCount: string;
  inventory: string;
  noProducts: string;
  addProduct: string;
  productName: string;
  price: string;
  stock: string;
  imageUrl: string;
  saveProduct: string;
  welcome: string;
  signOut: string;
};

const messages: Record<Locale, Messages> = {
  ar: {
    announcement: "مختارات بعناية، وتجربة تسوق بسيطة وسلسة",
    search: "ابحث عن منتج...",
    collections: "الأقسام",
    newArrivals: "وصل حديثاً",
    account: "حسابي",
    cart: "السلة",
    heroEyebrow: "اختيارات صُنعت لتدوم",
    heroTitle: "اكتشف ما يجعل يومك أجمل.",
    heroBody: "منتجات مختارة بعناية، بتصميم بسيط وتجربة تسوق مريحة.",
    explore: "اكتشف المجموعة",
    allProducts: "تسوّق المجموعة",
    emptyTitle: "بداية جميلة، ومساحة لشيء مميز.",
    emptyBody: "لا توجد منتجات في المتجر حتى الآن. أضف أول منتج من لوحة الإدارة ليظهر هنا.",
    admin: "لوحة الإدارة",
    addFirstProduct: "إضافة أول منتج",
    currency: "ج.م",
    checkout: "إتمام الطلب",
    subtotal: "الإجمالي",
    remove: "إزالة",
    continueShopping: "مواصلة التسوق",
    setupTitle: "أهلاً بك. لنبدأ إعداد متجرك.",
    setupBody: "أدخل بيانات متجرك وحساب المدير. يمكنك تعديلها لاحقاً.",
    storeName: "اسم المتجر",
    logoUrl: "رابط الشعار (اختياري)",
    defaultLanguage: "اللغة الافتراضية",
    currencyLabel: "العملة",
    ownerName: "اسم المدير",
    email: "البريد الإلكتروني",
    password: "كلمة المرور (٨ أحرف على الأقل)",
    setupButton: "إنشاء المتجر",
    setupError: "تعذر إعداد المتجر. تحقق من البيانات واتصال قاعدة البيانات وحاول مجدداً.",
    loginTitle: "تسجيل دخول المدير",
    loginButton: "دخول",
    backToStore: "العودة للمتجر",
    dashboard: "نظرة عامة",
    products: "المنتجات",
    orders: "الطلبات",
    customers: "العملاء",
    productCount: "إجمالي المنتجات",
    inventory: "قيمة المخزون",
    noProducts: "كتالوجك جاهز لأول منتج.",
    addProduct: "إضافة منتج",
    productName: "اسم المنتج",
    price: "السعر",
    stock: "الكمية",
    imageUrl: "رابط الصورة (اختياري)",
    saveProduct: "حفظ المنتج",
    welcome: "مرحباً",
    signOut: "تسجيل الخروج",
  },
  en: {
    announcement: "Thoughtfully chosen. Made simple.",
    search: "Search for a product...",
    collections: "Collections",
    newArrivals: "New arrivals",
    account: "Account",
    cart: "Bag",
    heroEyebrow: "Thoughtfully made to last",
    heroTitle: "Find something that brightens your day.",
    heroBody: "Considered essentials, with a simpler way to shop.",
    explore: "Explore the collection",
    allProducts: "Shop the collection",
    emptyTitle: "A fresh start, ready for something special.",
    emptyBody: "There are no products yet. Add your first product in the admin panel to see it here.",
    admin: "Admin",
    addFirstProduct: "Add your first product",
    currency: "EGP",
    checkout: "Checkout",
    subtotal: "Subtotal",
    remove: "Remove",
    continueShopping: "Continue shopping",
    setupTitle: "Welcome. Let's set up your store.",
    setupBody: "Add your store details and create the owner account. You can update these later.",
    storeName: "Store name",
    logoUrl: "Logo URL (optional)",
    defaultLanguage: "Default language",
    currencyLabel: "Currency",
    ownerName: "Owner name",
    email: "Email address",
    password: "Password (at least 8 characters)",
    setupButton: "Create store",
    setupError: "Could not set up the store. Check your details and database connection, then try again.",
    loginTitle: "Admin sign in",
    loginButton: "Sign in",
    backToStore: "Back to store",
    dashboard: "Overview",
    products: "Products",
    orders: "Orders",
    customers: "Customers",
    productCount: "Total products",
    inventory: "Inventory value",
    noProducts: "Your catalog is ready for its first product.",
    addProduct: "Add product",
    productName: "Product name",
    price: "Price",
    stock: "Quantity",
    imageUrl: "Image URL (optional)",
    saveProduct: "Save product",
    welcome: "Welcome",
    signOut: "Sign out",
  },
  fr: {
    announcement: "Des essentiels choisis avec soin, en toute simplicité.",
    search: "Rechercher un produit...",
    collections: "Collections",
    newArrivals: "Nouveautés",
    account: "Compte",
    cart: "Panier",
    heroEyebrow: "Pensé pour durer",
    heroTitle: "Découvrez ce qui embellit votre quotidien.",
    heroBody: "Des essentiels choisis avec soin, dans une expérience simple et agréable.",
    explore: "Découvrir la collection",
    allProducts: "Voir la collection",
    emptyTitle: "Un nouveau départ, prêt à accueillir de belles choses.",
    emptyBody: "La boutique ne contient pas encore de produits. Ajoutez-en un depuis l'administration.",
    admin: "Administration",
    addFirstProduct: "Ajouter le premier produit",
    currency: "EGP",
    checkout: "Commander",
    subtotal: "Sous-total",
    remove: "Supprimer",
    continueShopping: "Continuer mes achats",
    setupTitle: "Bienvenue. Créons votre boutique.",
    setupBody: "Renseignez les informations de la boutique et créez le compte administrateur.",
    storeName: "Nom de la boutique",
    logoUrl: "URL du logo (facultatif)",
    defaultLanguage: "Langue par défaut",
    currencyLabel: "Devise",
    ownerName: "Nom du propriétaire",
    email: "Adresse e-mail",
    password: "Mot de passe (8 caractères minimum)",
    setupButton: "Créer la boutique",
    setupError: "Impossible de configurer la boutique. Vérifiez les informations et la connexion à la base de données.",
    loginTitle: "Connexion administrateur",
    loginButton: "Se connecter",
    backToStore: "Retour à la boutique",
    dashboard: "Vue d'ensemble",
    products: "Produits",
    orders: "Commandes",
    customers: "Clients",
    productCount: "Nombre de produits",
    inventory: "Valeur du stock",
    noProducts: "Votre catalogue attend son premier produit.",
    addProduct: "Ajouter un produit",
    productName: "Nom du produit",
    price: "Prix",
    stock: "Quantité",
    imageUrl: "URL de l'image (facultatif)",
    saveProduct: "Enregistrer",
    welcome: "Bienvenue",
    signOut: "Déconnexion",
  },
};

export function getMessages(locale: Locale): Messages {
  return messages[locale];
}

export function localizedProductName(
  product: { nameAr: string; nameEn: string; nameFr: string },
  locale: Locale,
): string {
  if (locale === "en") return product.nameEn;
  if (locale === "fr") return product.nameFr;
  return product.nameAr;
}

export function localeDirection(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}
