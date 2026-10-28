import Link from "next/link";

export const metadata = { title: "Privacy Policy" };

// Plain-language description of what the app stores and sends today. Keep it in step with the PRD (sections 6, 7, 8).

const LINK =
  "text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl space-y-8 p-6">
      <header className="space-y-2">
        <h1 className="font-german text-title-lg">Privacy Policy</h1>
        <p className="text-ink-2">
          This page says in plain words what Lang Buddy keeps about you, what it sends to other services to work, and
          how you can remove it.
        </p>
      </header>

      <section aria-labelledby="keeps" className="space-y-3">
        <h2 id="keeps" className="text-title">
          What we keep
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Your account:</strong> your email address (you sign in with a code or link we email you, or with Google, so
            we keep no password) and the name you gave when you started. If you sign in with Google, Google also tells our
            sign-in provider your name and the address of your profile picture; they are kept with your account and we do not use them anywhere.
          </li>
          <li>
            <strong>Who can see it:</strong> the person who runs Lang Buddy has an admin page that shows your email address, your name, how far
            you are in the lessons, simple counts such as quiz answers, and any feedback you send. That page does not show your chat messages,
            saved words, notes or recordings.
          </li>
          <li>
            <strong>Your learning:</strong> the words you save, your personal notes, every quiz answer (which question
            type and topic, whether it was right, and when). Your streak and weekly goal are worked out from these and
            from the days you saved words or asked the tutor a question. We also record which days you used the app, as a date
            and nothing more, so we can see how many people use it each day.
          </li>
          <li>
            <strong>Tutor chat:</strong> your messages and the tutor&apos;s replies are deleted automatically after 30
            days. For each question you ask we also keep only its topic (for example &ldquo;Cases&rdquo;) and the time,
            with none of your words, for 60 days. We use this to suggest what to practice.
          </li>
          <li>
            <strong>Feedback you send:</strong> when you use Send feedback we keep your message, the kind you chose, the
            page you were on, your browser and window size, and whether you use light or dark. It is linked to your account, is read
            only by us, and is deleted with your account. Please do not put passwords or personal details in it.
          </li>
          <li>
            <strong>Counters:</strong> to keep costs under control we count how many translations and quizzes you
            start each hour. These counters hold no text and are deleted after a day. We also keep a cost counter for the tutor (which feature ran, how many tokens it used and what it cost, with no account and no text), so we can keep spending under a fixed limit; it is deleted after 40 days.
          </li>
          <li>
            <strong>Shared dictionary:</strong> when you look up a new word, its dictionary entry is saved for everyone.
            The entry contains only that word&apos;s dictionary details, never your sentence, and we note which account asked for it so we can
            limit how many new words one person looks up per hour.
          </li>
        </ul>
      </section>

      <section aria-labelledby="sends" className="space-y-3">
        <h2 id="sends" className="text-title">
          What we send to other services
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Anthropic (Claude)</strong> writes the tutor&apos;s replies, dictionary entries, translations, quiz
            questions and topic labels. To do that we send it what you type in the tutor and translator, the word you
            tapped with its sentence, and the words and note examples a quiz is made from. We do not send your email
            address.
          </li>
          <li>
            <strong>Microsoft Azure (Speech)</strong> turns German text into audio when you press Listen. We send only
            the German words or sentence to be read, never your email address or name. Each recording is stored once and
            shared, so it holds nothing about you. When you use <strong>Say it</strong>, your voice is sent through our
            server to Azure to be scored, and is not kept by us: we keep only the scores, the sentence and the words to
            work on. Please read Microsoft&apos;s own terms for how it handles audio.
          </li>
          <li>
            <strong>Google</strong>, only if you choose Continue with Google: you are sent to Google&apos;s own sign-in page, and
            Google tells us your email address and name. Google learns that you signed in to Lang Buddy. We send it nothing else.
          </li>
          <li>
            <strong>Supabase</strong> stores your account and data and handles signing you in.
          </li>
          <li>
            <strong>Vercel</strong> hosts the website.
          </li>
          <li>
            <strong>Sentry</strong> receives error reports when something breaks, stored in the EU (Germany). A report holds the error, the
            page address without anything after a question mark, your browser and an anonymous account number. It never holds what you
            typed, your email address, your name or cookies.
          </li>
        </ul>
        <p className="text-ink-2">
          We do not use advertising or analytics tools, and we do not sell your data.
        </p>
      </section>

      <section aria-labelledby="cookies" className="space-y-3">
        <h2 id="cookies" className="text-title">
          Cookies and local storage
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Sign-in cookies</strong> keep you signed in. The app cannot work without them.
          </li>
          <li>
            <strong>A time zone cookie</strong> (<code>tz</code>, one year) holds the name of your time zone, such as
            Asia/Kolkata, so that a day and a week start at midnight where you are. It holds nothing else.
          </li>
          <li>
            <strong>Your light or dark choice</strong> is saved in your browser&apos;s local storage and never leaves
            your device.
          </li>
        </ul>
      </section>

      <section aria-labelledby="control" className="space-y-3">
        <h2 id="control" className="text-title">
          Removing your data
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Clear history</strong> in the Ask tab deletes your tutor messages and your topic labels straight
            away.
          </li>
          <li>You can delete any saved word (its review card goes with it) or personal note yourself.</li>
        </ul>
      </section>

      <p>
        <Link href="/login" className={LINK}>
          Back to sign in
        </Link>
      </p>
    </main>
  );
}
