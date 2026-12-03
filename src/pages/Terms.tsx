import { Link } from 'react-router-dom';
import { DraftNotice, LegalPage, List, OperatorSection, Section } from '../components/LegalPage';

export default function Terms() {
  return (
    <LegalPage eyebrow="THE RULES OF THE DOCK" title="TERMS OF USE" updated="October 2026">
      <p>
        Dockline is a place for commercial fishing crew, captains and vendors to find each other. By creating an account
        or using the site you agree to these terms. If you do not agree, please do not use it.
      </p>

      <OperatorSection title="Who runs this site" lead="This copy of Dockline is run by" />

      <Section title="Your account">
        <List items={[
          'Give your real name and a working email address, and keep your password to yourself. You are responsible for what happens under your account.',
          'You must be at least 18 years old to use Dockline.',
          'We may suspend or remove accounts that break these terms or put other people at risk.',
        ]} />
      </Section>

      <Section title="Jobs, crew listings and what you post">
        <List items={[
          'Post only what is true and what you have the right to share. Do not post a job you are not offering, or a profile that is not yours.',
          'Captains must apply and be approved before they can post jobs or recruit crew. Approval means we looked at the application. It is not a certification of any captain, boat or business.',
          'Dockline is a bulletin board. We do not employ crew, we do not run any vessel, and we are not a party to any agreement you make with another member. Check licences, insurance, safety gear and pay terms yourself before you sign on.',
          'Pay, share and conditions in a listing are the poster’s statements, not ours.',
          'Reviews are for people who were hired or who hired someone through Dockline. Write only what you experienced, keep it civil, and do not review yourself, trade reviews for favors, or use a review to threaten or get back at someone. We can remove a review that breaks these rules, and the person reviewed can reply once.',
        ]} />
      </Section>

      <Section title="Things you must not do">
        <List items={[
          'Harass, threaten or discriminate against anyone, or post anything unlawful.',
          'Post spam, scams, or listings meant to collect personal details or money.',
          'Copy contact details or resumes from Dockline in bulk, or use them for anything other than the job or crew match they were shared for.',
          'Try to break, overload or get around the security of the site, or use someone else’s account.',
        ]} />
        <p>
          Posts can be reported from The Loop. Admins may remove content or accounts at their discretion.
        </p>
      </Section>

      <Section title="Regulations, tides, weather and prices">
        <p>
          Regulations, seasons, tides, weather, news and prices shown on Dockline are for general information only and can
          be out of date or wrong. Fishing rules change by emergency order. <strong className="text-white">Always confirm
          with the managing agency</strong> (for example ADF&amp;G, WDFW, NOAA Fisheries or your state agency) and with
          official marine forecasts and notices to mariners before you act on anything you read here. Nothing on Dockline
          is navigation, safety or legal advice. Items marked EXAMPLE are sample content, not real listings.
        </p>
      </Section>

      <Section title="Your content">
        <p>
          You keep ownership of what you post. By posting you give Dockline permission to store it and show it to other
          users as the site works (for example showing a job to people browsing jobs). You can delete your jobs, crew
          profiles and posts at any time from your Hub, and deleted items and their photos are removed from our systems.
        </p>
      </Section>

      <Section title="No warranty, limited liability">
        <p>
          Dockline is provided as is, without promises that it will always be available or error free. To the extent the
          law allows, we are not liable for losses that come from using the site or from dealings between members,
          including injury, lost income or lost gear. Nothing here limits any right you have that cannot lawfully be
          limited.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          We may update these terms. When the changes matter, we will say so on the site. Using Dockline after a change
          means you accept the new terms. How we handle your information is described in
          the <Link to="/privacy" className="text-maritime underline underline-offset-2 hover:text-white">Privacy page</Link>.
        </p>
      </Section>

      <DraftNotice />
    </LegalPage>
  );
}
