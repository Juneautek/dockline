import { Link } from 'react-router-dom';
import { DraftNotice, LegalPage, List, OperatorSection, Section } from '../components/LegalPage';

export default function Privacy() {
  return (
    <LegalPage eyebrow="WHAT WE KEEP AND WHO SEES IT" title="PRIVACY" updated="October 2026">
      <p>
        Short version: we keep what you give us so the site can work, we show each piece only to the people it is meant
        for, we do not sell anything, and we do not run ads or tracking.
      </p>

      <OperatorSection title="Who is responsible for your information" lead="Your information on this copy of Dockline is held by" />

      <Section title="What we store">
        <List items={[
          <>Your <strong className="text-white">name, email and password</strong>. The password is stored only as a one-way hash, so nobody can read it back.</>,
          'Your role (crew, captain or vendor) and, for captains, your application and its approval status.',
          'What you add: profile photo, boat details, job and crew listings, posts, replies, likes, saved jobs and posts, reviews, and the messages and applications you send.',
          'Reminders you set up: the licences, permits and certificates you list with their expiry dates, the fisheries you watch, and a record of which reminder emails were sent so none repeats. These are private to you.',
          'Job alerts (and, for captains, crew alerts) you save: the keyword, harbor, position or role, and willing-to-travel choice of each search, whether its email is on, and when you last looked at it. A new job that matches is emailed to you; the email names the job and boat and never includes a phone number. These are private to you.',
          'Harbor notes: services you add to a harbor on the Map (such as "Diesel at the city dock", with the name of the place if you give one) and the "still there" confirmations you make, with their dates. A note is shown to others only after an administrator approves it, and never with your name. If you delete your account, a note that was already approved stays on the harbor without your name; notes still waiting for review are deleted.',
          'One-time links we email you to confirm your address and to reset a forgotten password. Only a scrambled copy of each link is kept, and it stops working after use.',
          'A session cookie that keeps you signed in. It is the only cookie we set, and the site cannot work without it.',
          'Messages you send through the Contact page, and posts that people report.',
        ]} />
      </Section>

      <Section title="Who can see what">
        <List items={[
          <><strong className="text-white">Public:</strong> job and crew listings, posts, and the names and photos on them. Anyone can read these without an account.</>,
          <><strong className="text-white">Reviews</strong> are public. A review shows the name of the person who wrote it, the stars, their words, the position it was for, and any reply, to anyone who opens it. Only the two people on a hire can write one.</>,
          <><strong className="text-white">Captain phone numbers</strong> are shown only to signed-in users, and not at all if the captain chose to hide theirs.</>,
          <><strong className="text-white">Resumes</strong> are private. Only you, an approved captain, and Dockline admins can open one.</>,
          <><strong className="text-white">Your email</strong> is shown to the other person only when you apply for a job or send a recruit offer, so they can reply.</>,
          <><strong className="text-white">Account emails</strong> (confirmation and password reset) are sent through the mail service this site is set up with. We use your address for those and to reply to you, not for marketing.</>,
          'Admins can see account details and contact messages as needed to run the site and review captain applications. They can suspend an account (it cannot sign in and its listings and posts are hidden) or remove content that breaks the rules, and each of those actions is written to a log. You are emailed when it happens to you.',
        ]} />
      </Section>

      <Section title="Other sites your browser talks to">
        <p>Some features load directly from outside services, which can see your IP address and browser details the way any website you visit can:</p>
        <List items={[
          'Map tiles from Esri (ArcGIS), and map marker images from cdnjs.',
          'Tide predictions from NOAA and weather and wave data from Open-Meteo.',
          'Fonts from Google Fonts.',
          'Sample photos from Unsplash, shown only on example listings.',
          'Google Maps, only if you click an “open in Google Maps” link.',
        ]} />
        <p>
          News and alerts are fetched by our server from ADF&amp;G, the Coast Guard and fishing news feeds, so those sites do not see you.
        </p>
      </Section>

      <Section title="What we do not do">
        <List items={[
          'Sell, rent or share your information for advertising.',
          'Use analytics, advertising or tracking scripts.',
          'Send your information to AI services. Dockline has none.',
        ]} />
      </Section>

      <Section title="Your choices">
        <List items={[
          <>Edit your profile, change your password or delete your jobs, crew profiles, posts and messages any time from your <Link to="/hub" className="text-maritime underline underline-offset-2 hover:text-white">Hub</Link>. Deleting a listing also deletes its photos and any stored contact details.</>,
          <><strong className="text-white">Download your data.</strong> <Link to="/edit-profile" className="text-maritime underline underline-offset-2 hover:text-white">Edit Profile</Link> has a button that gives you one file with everything we hold that belongs to you.</>,
          <><strong className="text-white">Delete your account.</strong> The same page can delete your account for good. That removes your profile, listings, posts, replies, saved jobs and posts, your job and crew alerts, your harbor confirmations, reviews you wrote and reviews about you, your licence and season reminders, resume and photos, and every application or offer you sent or received (the other person loses their copy too), as well as reposts and quotes of your posts. It cannot be undone. A report you filed about someone else’s post stays, without your name or email, so the post can still be reviewed. Backups, if the people running this site keep any, age out on their schedule.</>,
          <>If you cannot sign in, or want something else, <Link to="/contact?topic=account" className="text-maritime underline underline-offset-2 hover:text-white">contact us</Link> from the email on your account.</>,
        ]} />
      </Section>

      <Section title="Keeping it safe">
        <p>
          Connections are encrypted when the site is served over HTTPS, sign-in attempts are rate limited, and uploads are
          checked and stored under random names. No system is perfectly secure. Please use a password you do not use anywhere
          else, and tell us right away if something looks wrong.
        </p>
      </Section>

      <DraftNotice />
    </LegalPage>
  );
}
