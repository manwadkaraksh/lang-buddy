import Link from "next/link";

export const metadata = { title: "Terms of Use" };

// Plain-language terms for what the app is today: free, no payments, an AI tutor, optional speaking practice. Keep it in step with the
// Privacy page and the PRD (sections 8.1, 8.14 and 10). Not legal advice: see the notes in task.md before real users arrive.

const LINK =
  "text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl space-y-8 p-6">
      <header className="space-y-2">
        <h1 className="font-german text-title-lg">Terms of Use</h1>
        <p className="text-ink-2">
          These are the rules for using Lang Buddy, in plain words. By signing in you agree to them. Last updated 26
          October 2026.
        </p>
      </header>

      <section aria-labelledby="what" className="space-y-3">
        <h2 id="what" className="text-title">
          What Lang Buddy is
        </h2>
        <p>
          Lang Buddy is a free app for learning German from level A1: lessons, a tutor you can ask questions, a
          dictionary, a translator, quizzes, and optional listening and speaking practice. It is a learning aid. It is
          not a school, and it does not prepare you for any particular exam or promise a result.
        </p>
      </section>

      <section aria-labelledby="account" className="space-y-3">
        <h2 id="account" className="text-title">
          Your account
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>You sign in with an email address (we email you a code, and a link, so there is no password) or with your Google account. One account is for one person.</li>
          <li>Lang Buddy is meant for people aged 16 and over. If you are younger, please ask a parent or guardian first.</li>
          <li>
            Keep your sign-in details to yourself and do not let other people use your account. If you think someone
            else has got into it, tell us through Send feedback (in your account menu).
          </li>
          <li>You can stop using Lang Buddy at any time.</li>
        </ul>
      </section>

      <section aria-labelledby="fair" className="space-y-3">
        <h2 id="fair" className="text-title">
          Using it fairly
        </h2>
        <p>Please use Lang Buddy to learn German, for yourself. Please do not:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>try to get round the limits (for example the hourly limits on tutor messages, translations and quizzes);</li>
          <li>use scripts or bots, copy the app&apos;s content in bulk, or try to break or overload it;</li>
          <li>put anything unlawful, abusive or hateful into the tutor, the translator or your notes;</li>
          <li>put other people&apos;s personal details, or your own passwords, into the app.</li>
        </ul>
        <p>We may limit or stop an account that does this, to protect the app and the other people who use it.</p>
      </section>

      <section aria-labelledby="ai" className="space-y-3">
        <h2 id="ai" className="text-title">
          The tutor, translations and speaking scores
        </h2>
        <p>
          The tutor, dictionary entries, translations and some quiz questions are written by an AI (Claude, from
          Anthropic). It is often right, but it can be wrong or unclear, so check anything important, such as a
          translation you plan to send to someone. The speaking score (marked Beta) is an automatic estimate and can be
          wrong too. Our lessons can also contain mistakes; if you find one, please tell us.
        </p>
      </section>

      <section aria-labelledby="yours" className="space-y-3">
        <h2 id="yours" className="text-title">
          Your words and notes, and our content
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>What you write is yours:</strong> your notes, your saved words and what you type to the tutor. You
            let us store it and process it so the app can work, including sending the parts that are needed to the
            services listed in the{" "}
            <Link href="/privacy" className={LINK}>
              Privacy Policy
            </Link>
            .
          </li>
          <li>
            <strong>Feedback:</strong> if you send us feedback, we may use it to improve Lang Buddy without owing you
            anything for it.
          </li>
          <li>
            <strong>What we made is ours:</strong> the lessons, characters, drawings, design and software belong to
            Lang Buddy or are used with permission. You may use them to learn. You may not copy, sell or hand them on.
          </li>
        </ul>
      </section>

      <section aria-labelledby="free" className="space-y-3">
        <h2 id="free" className="text-title">
          It is free, and it can change
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Lang Buddy is free to use today. If that ever changes, we will tell you first, and you will never be charged without agreeing to it.</li>
          <li>
            To keep our costs under control we set limits, and some features can pause for a while when a limit is
            reached (for example, the tutor can show a message that it is resting). Lessons, your Collection and Practice
            from saved words keep working.
          </li>
          <li>
            We may add, change or remove features, and Lang Buddy may be unavailable now and then. We try to keep it
            running but do not promise it will always be.
          </li>
        </ul>
      </section>

      <section aria-labelledby="liability" className="space-y-3">
        <h2 id="liability" className="text-title">
          What we cannot promise
        </h2>
        <p>
          Lang Buddy is provided as it is. We do our best, but we cannot promise it will be free of mistakes or always
          available, or that you will reach a certain level. As far as the law allows, we are not responsible for losses
          that come from using it or from not being able to use it. Nothing in these terms takes away any right you have
          by law, and nothing limits responsibility that the law does not allow us to limit.
        </p>
      </section>

      <section aria-labelledby="end" className="space-y-3">
        <h2 id="end" className="text-title">
          Ending your account
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            To have your account and everything saved in it deleted, ask us through Send feedback (in your account
            menu) and we will do it. You can also clear your tutor history and delete saved words and notes yourself, as
            described in the{" "}
            <Link href="/privacy" className={LINK}>
              Privacy Policy
            </Link>
            .
          </li>
          <li>We may close an account that breaks these terms or that has been unused for a long time.</li>
        </ul>
      </section>

      <section aria-labelledby="changes" className="space-y-3">
        <h2 id="changes" className="text-title">
          Changes to these terms
        </h2>
        <p>
          We may update these terms as Lang Buddy grows. The date at the top shows when they last changed. If you keep
          using Lang Buddy after a change, you accept the new version; if a change matters a lot, we will say so in the
          app.
        </p>
      </section>

      <p>
        <Link href="/privacy" className={LINK}>
          Privacy Policy
        </Link>
        {" · "}
        <Link href="/login" className={LINK}>
          Back to sign in
        </Link>
      </p>
    </main>
  );
}
