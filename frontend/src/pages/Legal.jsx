import { Link } from "react-router-dom";
import Logo from "../components/Logo";
import { useLanguage } from "../context/LanguageContext";

const CONTACT = "tanvirdev105@gmail.com";
const UPDATED = { en: "Last updated: 1 January 2027", bn: "সর্বশেষ হালনাগাদ: ১ জানুয়ারি ২০২৭" };

const CONTENT = {
  privacy: {
    en: {
      title: "Privacy Policy",
      intro:
        "Ledgerly is a personal finance app that helps you track salary, income, expenses, budgets and savings goals. This policy explains what data Ledgerly collects, why, and the choices you have. Ledgerly is operated by an individual developer; for any privacy question, contact " + CONTACT + ".",
      sections: [
        ["Data we collect", [
          "Account data: your name and email address. If you sign up with a password, only a securely hashed version of the password is stored — never the password itself.",
          "Google sign-in data: if you choose “Continue with Google”, Google shares your name, email address and profile picture with Ledgerly so your account can be created and you can sign in. Ledgerly does not receive your Google password and does not access your Gmail, Drive, or any other Google data.",
          "Financial data you enter: salary records, income and expense transactions, categories, budgets and savings goals that you add yourself. Ledgerly does not connect to your bank and cannot see your bank accounts.",
          "Technical data: a session cookie that keeps you signed in, plus basic server logs needed to run and secure the service.",
        ]],
        ["How we use your data", [
          "To provide the app: signing you in, showing your ledger, budgets, goals and reports, and calculating totals.",
          "To secure your account, for example by invalidating other sessions when you change your password.",
          "To send account emails you request, such as a password-reset link.",
        ]],
        ["What we never do", [
          "We do not sell your personal or financial data.",
          "We do not share your data with advertisers, and Ledgerly shows no ads.",
          "Your financial records are scoped to your account only; other users cannot see them.",
        ]],
        ["Where data is stored", [
          "Data is stored in a cloud database and served through our hosting providers (the website and API hosts and the database provider). These providers process data only to run the service.",
        ]],
        ["Your choices and rights", [
          "Export: you can export your transactions as CSV or your complete data as JSON from Settings at any time.",
          "Deletion: you can delete your account and all of its data from Settings. Deletion is permanent.",
          "Access and correction: you can view and edit your records and profile in the app, or contact us at " + CONTACT + " for help with your data.",
        ]],
        ["Cookies", [
          "Ledgerly uses one essential, httpOnly session cookie to keep you signed in. It is not used for advertising or cross-site tracking. Your language and theme preferences are stored locally in your browser.",
        ]],
        ["Children", [
          "Ledgerly is not directed at children under 13, and we do not knowingly collect data from them.",
        ]],
        ["Changes to this policy", [
          "If this policy changes, the updated version will be posted on this page with a new “last updated” date.",
        ]],
        ["Contact", [
          "Questions about privacy or your data: " + CONTACT,
        ]],
      ],
    },
    bn: {
      title: "গোপনীয়তা নীতি",
      intro:
        "লেজারলি একটি ব্যক্তিগত অর্থ ব্যবস্থাপনার অ্যাপ, যা বেতন, আয়, খরচ, বাজেট ও সঞ্চয়ের লক্ষ্যের হিসাব রাখতে সাহায্য করে। এই নীতিতে বলা আছে লেজারলি কী তথ্য সংগ্রহ করে, কেন করে এবং আপনার কী কী সুযোগ আছে। লেজারলি একজন স্বতন্ত্র ডেভেলপার পরিচালনা করেন; গোপনীয়তা সংক্রান্ত যেকোনো প্রশ্নে যোগাযোগ করুন: " + CONTACT,
      sections: [
        ["আমরা যে তথ্য সংগ্রহ করি", [
          "অ্যাকাউন্টের তথ্য: আপনার নাম ও ইমেইল ঠিকানা। পাসওয়ার্ড দিয়ে নিবন্ধন করলে পাসওয়ার্ডের নিরাপদ হ্যাশ সংরক্ষণ করা হয় — আসল পাসওয়ার্ড কখনোই নয়।",
          "গুগল সাইন-ইনের তথ্য: “গুগল দিয়ে চালিয়ে যান” বেছে নিলে গুগল আপনার নাম, ইমেইল ঠিকানা ও প্রোফাইল ছবি লেজারলির সঙ্গে ভাগ করে, যাতে আপনার অ্যাকাউন্ট তৈরি ও সাইন ইন করা যায়। লেজারলি আপনার গুগল পাসওয়ার্ড পায় না এবং আপনার জিমেইল, ড্রাইভ বা অন্য কোনো গুগল তথ্যে প্রবেশ করে না।",
          "আপনার দেওয়া আর্থিক তথ্য: বেতনের রেকর্ড, আয়-ব্যয়ের লেনদেন, ক্যাটাগরি, বাজেট ও সঞ্চয়ের লক্ষ্য — যা আপনি নিজে যোগ করেন। লেজারলি আপনার ব্যাংকের সঙ্গে যুক্ত নয় এবং আপনার ব্যাংক অ্যাকাউন্ট দেখতে পারে না।",
          "কারিগরি তথ্য: সাইন ইন ধরে রাখার সেশন কুকি এবং সেবা চালানো ও নিরাপদ রাখার জন্য প্রয়োজনীয় সাধারণ সার্ভার লগ।",
        ]],
        ["তথ্য যেভাবে ব্যবহার করি", [
          "অ্যাপের সেবা দিতে: সাইন ইন, আপনার খাতা, বাজেট, লক্ষ্য ও রিপোর্ট দেখানো এবং হিসাব করা।",
          "অ্যাকাউন্ট নিরাপদ রাখতে, যেমন পাসওয়ার্ড বদলালে অন্য সেশন বাতিল করা।",
          "আপনার চাওয়া অ্যাকাউন্ট ইমেইল পাঠাতে, যেমন পাসওয়ার্ড রিসেটের লিংক।",
        ]],
        ["যা আমরা কখনো করি না", [
          "আপনার ব্যক্তিগত বা আর্থিক তথ্য বিক্রি করি না।",
          "বিজ্ঞাপনদাতাদের সঙ্গে তথ্য ভাগ করি না, লেজারলিতে কোনো বিজ্ঞাপন নেই।",
          "আপনার আর্থিক রেকর্ড শুধু আপনার অ্যাকাউন্টেই সীমাবদ্ধ; অন্য ব্যবহারকারীরা তা দেখতে পারেন না।",
        ]],
        ["তথ্য যেখানে সংরক্ষিত থাকে", [
          "তথ্য ক্লাউড ডেটাবেসে সংরক্ষিত থাকে এবং আমাদের হোস্টিং সেবাদাতাদের (ওয়েবসাইট ও API হোস্ট এবং ডেটাবেস সেবাদাতা) মাধ্যমে সরবরাহ করা হয়। তারা শুধু সেবা চালানোর জন্যই তথ্য প্রক্রিয়া করে।",
        ]],
        ["আপনার সুযোগ ও অধিকার", [
          "এক্সপোর্ট: সেটিংস থেকে যেকোনো সময় লেনদেন CSV বা সম্পূর্ণ তথ্য JSON হিসেবে এক্সপোর্ট করতে পারবেন।",
          "মুছে ফেলা: সেটিংস থেকে অ্যাকাউন্ট ও তার সব তথ্য মুছতে পারবেন। মুছে ফেলা স্থায়ী।",
          "দেখা ও সংশোধন: অ্যাপেই রেকর্ড ও প্রোফাইল দেখতে ও বদলাতে পারবেন, অথবা তথ্য সংক্রান্ত সাহায্যের জন্য " + CONTACT + " ঠিকানায় যোগাযোগ করতে পারবেন।",
        ]],
        ["কুকি", [
          "লেজারলি সাইন ইন ধরে রাখতে একটি প্রয়োজনীয় httpOnly সেশন কুকি ব্যবহার করে। এটি বিজ্ঞাপন বা অন্য সাইটে অনুসরণের জন্য ব্যবহৃত হয় না। ভাষা ও থিমের পছন্দ আপনার ব্রাউজারেই সংরক্ষিত থাকে।",
        ]],
        ["শিশু", [
          "লেজারলি ১৩ বছরের কম বয়সী শিশুদের জন্য নয় এবং জেনেশুনে তাদের তথ্য সংগ্রহ করা হয় না।",
        ]],
        ["নীতির পরিবর্তন", [
          "এই নীতি বদলালে হালনাগাদ সংস্করণ নতুন তারিখসহ এই পৃষ্ঠাতেই প্রকাশ করা হবে।",
        ]],
        ["যোগাযোগ", [
          "গোপনীয়তা বা আপনার তথ্য নিয়ে প্রশ্ন: " + CONTACT,
        ]],
      ],
    },
  },
  terms: {
    en: {
      title: "Terms of Service",
      intro:
        "These terms govern your use of Ledgerly, a personal finance app for tracking salary, income, expenses, budgets and savings goals. By creating an account or using Ledgerly, you agree to these terms. Ledgerly is operated by an individual developer; contact: " + CONTACT + ".",
      sections: [
        ["The service", [
          "Ledgerly lets you record salary, transactions, budgets and savings goals, and view reports based on the data you enter. Ledgerly is a record-keeping tool, not a bank, payment service, or financial adviser. Figures shown depend on the data you enter and are not financial advice.",
        ]],
        ["Your account", [
          "You are responsible for keeping your sign-in credentials safe and for activity under your account.",
          "Provide accurate account information and keep your email address up to date so account recovery works.",
          "You must be at least 13 years old to use Ledgerly.",
        ]],
        ["Acceptable use", [
          "Do not misuse the service: no attempts to break security, access other users' data, overload the service, or use Ledgerly for unlawful activity.",
          "Do not upload content that infringes others' rights or contains malicious code.",
        ]],
        ["Your data", [
          "Your financial records belong to you. You can export them (CSV/JSON) or delete your account and its data at any time from Settings.",
          "You grant Ledgerly only the permission needed to store and process your data to provide the service, as described in the Privacy Policy.",
        ]],
        ["Availability and changes", [
          "Ledgerly is provided “as is”. We work to keep it available and your data safe, but we cannot guarantee uninterrupted service or that the app will be error-free.",
          "Features may be added, changed or removed. If these terms change, the updated version will be posted on this page with a new date; continuing to use Ledgerly means you accept the updated terms.",
        ]],
        ["Limitation of liability", [
          "To the maximum extent permitted by law, Ledgerly's operator is not liable for indirect or consequential losses, or for decisions you make based on figures in the app. Keep your own backups by exporting your data regularly.",
        ]],
        ["Termination", [
          "You may stop using Ledgerly and delete your account at any time. We may suspend or close accounts that violate these terms or abuse the service.",
        ]],
        ["Contact", [
          "Questions about these terms: " + CONTACT,
        ]],
      ],
    },
    bn: {
      title: "সেবার শর্তাবলি",
      intro:
        "এই শর্তাবলি লেজারলি ব্যবহারের ক্ষেত্রে প্রযোজ্য — বেতন, আয়, খরচ, বাজেট ও সঞ্চয়ের লক্ষ্যের হিসাব রাখার ব্যক্তিগত অর্থ ব্যবস্থাপনার অ্যাপ। অ্যাকাউন্ট তৈরি বা লেজারলি ব্যবহার করলেই আপনি এই শর্তে সম্মত হচ্ছেন। লেজারলি একজন স্বতন্ত্র ডেভেলপার পরিচালনা করেন; যোগাযোগ: " + CONTACT,
      sections: [
        ["সেবা", [
          "লেজারলিতে আপনি বেতন, লেনদেন, বাজেট ও সঞ্চয়ের লক্ষ্য লিখে রাখতে এবং আপনার দেওয়া তথ্যের ভিত্তিতে রিপোর্ট দেখতে পারবেন। লেজারলি হিসাব রাখার একটি মাধ্যম, ব্যাংক, পেমেন্ট সেবা বা আর্থিক পরামর্শদাতা নয়। দেখানো হিসাব আপনার দেওয়া তথ্যের ওপর নির্ভর করে এবং তা আর্থিক পরামর্শ নয়।",
        ]],
        ["আপনার অ্যাকাউন্ট", [
          "সাইন-ইন তথ্য নিরাপদ রাখা এবং আপনার অ্যাকাউন্টের কার্যকলাপের দায়িত্ব আপনার।",
          "সঠিক অ্যাকাউন্ট তথ্য দিন এবং ইমেইল ঠিকানা হালনাগাদ রাখুন, যাতে অ্যাকাউন্ট পুনরুদ্ধার কাজ করে।",
          "লেজারলি ব্যবহারের জন্য বয়স কমপক্ষে ১৩ বছর হতে হবে।",
        ]],
        ["গ্রহণযোগ্য ব্যবহার", [
          "সেবার অপব্যবহার করবেন না: নিরাপত্তা ভাঙা, অন্য ব্যবহারকারীর তথ্যে প্রবেশ, সেবায় অতিরিক্ত চাপ সৃষ্টি বা বেআইনি কাজে লেজারলি ব্যবহার করা যাবে না।",
          "অন্যের অধিকার লঙ্ঘন করে বা ক্ষতিকর কোড আছে এমন কিছু আপলোড করবেন না।",
        ]],
        ["আপনার তথ্য", [
          "আপনার আর্থিক রেকর্ড আপনারই। সেটিংস থেকে যেকোনো সময় এক্সপোর্ট (CSV/JSON) বা অ্যাকাউন্ট ও তথ্য মুছতে পারবেন।",
          "গোপনীয়তা নীতিতে বর্ণিতভাবে সেবা দেওয়ার জন্য তথ্য সংরক্ষণ ও প্রক্রিয়াকরণের প্রয়োজনীয় অনুমতিই শুধু লেজারলিকে দিচ্ছেন।",
        ]],
        ["প্রাপ্যতা ও পরিবর্তন", [
          "লেজারলি “যেমন আছে” ভিত্তিতে দেওয়া হয়। সেবা চালু ও তথ্য নিরাপদ রাখতে আমরা চেষ্টা করি, তবে নিরবচ্ছিন্ন সেবা বা ত্রুটিমুক্ত অ্যাপের নিশ্চয়তা দিতে পারি না।",
          "ফিচার যোগ, পরিবর্তন বা সরানো হতে পারে। শর্ত বদলালে হালনাগাদ সংস্করণ নতুন তারিখসহ এই পৃষ্ঠাতে প্রকাশ করা হবে; লেজারলি ব্যবহার চালিয়ে গেলে হালনাগাদ শর্ত মেনে নিয়েছেন বলে ধরা হবে।",
        ]],
        ["দায়বদ্ধতার সীমা", [
          "আইনে যতটা অনুমোদিত, লেজারলির পরিচালক পরোক্ষ বা আনুষঙ্গিক ক্ষতি, কিংবা অ্যাপের হিসাবের ভিত্তিতে আপনার নেওয়া সিদ্ধান্তের জন্য দায়ী থাকবেন না। নিয়মিত এক্সপোর্ট করে নিজের ব্যাকআপ রাখুন।",
        ]],
        ["সমাপ্তি", [
          "যেকোনো সময় লেজারলি ব্যবহার বন্ধ ও অ্যাকাউন্ট মুছতে পারবেন। শর্ত ভঙ্গ বা সেবার অপব্যবহার করলে অ্যাকাউন্ট স্থগিত বা বন্ধ করা হতে পারে।",
        ]],
        ["যোগাযোগ", [
          "এই শর্ত নিয়ে প্রশ্ন: " + CONTACT,
        ]],
      ],
    },
  },
};

function LegalPage({ kind }) {
  const { lang } = useLanguage();
  const doc = CONTENT[kind][lang === "bn" ? "bn" : "en"];
  const other = kind === "privacy" ? "terms" : "privacy";
  const otherLabel =
    lang === "bn"
      ? other === "privacy" ? "গোপনীয়তা নীতি" : "সেবার শর্তাবলি"
      : other === "privacy" ? "Privacy Policy" : "Terms of Service";
  return (
    <div className="min-h-screen bg-ink-950 text-paper-200">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-6">
        <Logo />
        <Link to={`/${other}`} className="text-sm font-medium text-paper-400 transition hover:text-paper-100">
          {otherLabel}
        </Link>
      </header>
      <main className="mx-auto w-full max-w-3xl px-5 pb-20">
        <h1 className="font-display text-3xl font-semibold text-paper-100 sm:text-4xl">{doc.title}</h1>
        <p className="mt-2 text-sm text-paper-400">{UPDATED[lang === "bn" ? "bn" : "en"]}</p>
        <p className="mt-6 leading-relaxed text-paper-300">{doc.intro}</p>
        {doc.sections.map(([heading, paragraphs]) => (
          <section key={heading} className="mt-9">
            <h2 className="font-display text-xl font-semibold text-paper-100">{heading}</h2>
            {paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)} className="mt-3 leading-relaxed text-paper-300">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
        <p className="mt-12 text-sm text-paper-400">
          <Link to="/" className="font-medium text-gold-500 hover:underline">
            {lang === "bn" ? "হোমে ফিরুন" : "Back to home"}
          </Link>
        </p>
      </main>
    </div>
  );
}

export function Privacy() {
  return <LegalPage kind="privacy" />;
}

export function Terms() {
  return <LegalPage kind="terms" />;
}
