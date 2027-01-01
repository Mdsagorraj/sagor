import React from 'react';
import { useApp } from '../context/AppContext';

export const PrivacyPolicyPage: React.FC = () => {
  const { settings } = useApp();
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <article className="space-y-6 rounded-3xl border border-slate-200/90 bg-white p-6 leading-relaxed text-slate-700 sm:p-10">
        <header>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">গোপনীয়তা নীতি (Privacy Policy)</h1>
          <p className="mt-1 text-sm text-slate-500">সর্বশেষ হালনাগাদ: ডিসেম্বর ২০২৬ · QUIZ EARN</p>
        </header>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-slate-900">১. আমরা কী তথ্য সংগ্রহ করি</h2>
          <p className="text-sm">
            অ্যাকাউন্ট তৈরি ও লগইন সেবার জন্য আমরা Firebase Authentication-এর মাধ্যমে আপনার নাম, ইমেইল ঠিকানা ও প্রোফাইল ছবি (যদি Google Sign-In ব্যবহার করেন) সংগ্রহ করি। আপনার কুইজ স্কোর, সম্পন্ন লেভেল ও পরীক্ষার ফলাফল নিরাপদে সংরক্ষিত থাকে।
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-slate-900">২. তথ্যের নিরাপত্তা ও ব্যবহার</h2>
          <p className="text-sm">
            আপনার ব্যক্তিগত ইমেইল কখনোই পাবলিক লিডারবোর্ডে প্রকাশ করা হয় না। সব কুইজ ও পরীক্ষার উত্তর সার্ভার সাইডে যাচাই করা হয় এবং ডুপ্লিকেট সাবমিশন প্রতিরোধ করা হয়। আমরা কখনোই ব্যবহারকারীর ব্যক্তিগত তথ্য তৃতীয় পক্ষের কাছে বিক্রি করি না।
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-slate-900">৩. তৃতীয় পক্ষের বিজ্ঞাপন</h2>
          <p className="text-sm">
            ওয়েবসাইটের কার্যক্রম পরিচালনার জন্য অনুমোদিত বিজ্ঞাপন নেটওয়ার্ক (যেমন Advertica এবং অনুমোদনের পর Start.io) ব্যবহৃত হতে পারে। এসব সেবা তাদের নিজস্ব কুকি ও গোপনীয়তা নীতি অনুসরণ করে। বিজ্ঞাপন দেখার বা ক্লিকের জন্য কোনো ব্যবহারকারীকে পয়েন্ট বা পুরস্কার দেওয়া হয় না।
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-slate-900">৪. যোগাযোগ</h2>
          <p className="text-sm">
            গোপনীয়তা সংক্রান্ত যেকোনো প্রশ্নের জন্য যোগাযোগ করুন: <strong>{settings.supportEmail}</strong>।
          </p>
        </section>
      </article>
    </div>
  );
};

export const TermsPage: React.FC = () => {
  const { settings } = useApp();
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <article className="space-y-6 rounded-3xl border border-slate-200/90 bg-white p-6 leading-relaxed text-slate-700 sm:p-10">
        <header>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">ব্যবহারের শর্তাবলি (Terms &amp; Conditions)</h1>
          <p className="mt-1 text-sm text-slate-500">সর্বশেষ হালনাগাদ: ডিসেম্বর ২০২৬ · QUIZ EARN</p>
        </header>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-slate-900">১. ন্যায্য ব্যবহার ও কুইজ নীতিমালা</h2>
          <p className="text-sm">
            QUIZ EARN একটি শিক্ষামূলক বাংলা কুইজ ও অনলাইন পরীক্ষা প্ল্যাটফর্ম। কোনো বট, স্ক্রিপ্ট বা অসদুপায় অবলম্বন করে পয়েন্ট অর্জনের চেষ্টা করলে অ্যাকাউন্ট স্থায়ীভাবে বাতিল করা হতে পারে।
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-slate-900">২. পয়েন্ট ও পেমেন্ট নীতি</h2>
          <p className="text-sm">
            কুইজ ও পরীক্ষায় সঠিক উত্তর দিয়ে অর্জিত পয়েন্টগুলো শুধুমাত্র সার্ভার-যাচাইয়ের মাধ্যমে হিসাব হয়। ব্যবহারকারীরা নিজ থেকে পয়েন্ট পরিবর্তন করতে পারবেন না। বৈধ পয়েন্ট দিয়ে বিকাশ, নগদ, রকেট বা ব্যাংক অ্যাকাউন্টে উত্তোলনের অনুরোধ পাঠানো যায়, যা অ্যাডমিন যাচাই করে পরিশোধ করেন। কোনো অনুরোধ বাতিল হলে পয়েন্ট স্বয়ংক্রিয়ভাবে ফেরত দেওয়া হয়।
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-slate-900">৩. বিজ্ঞাপন নীতিমালা</h2>
          <p className="text-sm">
            বিজ্ঞাপন দেখার, লোড করার বা ক্লিক করার বিনিময়ে কোনো পয়েন্ট, বোনাস বা সুবিধা প্রদান করা হয় না। কৃত্রিমভাবে বিজ্ঞাপনে ক্লিক করা কঠোরভাবে নিষিদ্ধ।
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-slate-900">৪. সহায়তা</h2>
          <p className="text-sm">
            শর্তাবলি সম্পর্কে জানতে ইমেইল করুন: <strong>{settings.supportEmail}</strong>।
          </p>
        </section>
      </article>
    </div>
  );
};
