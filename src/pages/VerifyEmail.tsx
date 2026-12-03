import ConfirmLinkPage from '../components/ConfirmLinkPage';

export default function VerifyEmail() {
  return (
    <ConfirmLinkPage
      endpoint="/api/auth/verify" working="CONFIRMING YOUR EMAIL..."
      doneTitle="EMAIL CONFIRMED" doneText="You are all set. Welcome aboard."
      failRetry={{ label: 'SIGN IN FOR A NEW LINK', to: '/login?next=/' }}
    />
  );
}
