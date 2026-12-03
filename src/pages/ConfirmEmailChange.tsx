import ConfirmLinkPage from '../components/ConfirmLinkPage';

export default function ConfirmEmailChange() {
  return (
    <ConfirmLinkPage
      endpoint="/api/auth/email/confirm" working="CHANGING YOUR EMAIL..."
      doneTitle="EMAIL CHANGED" doneText="This address is now the one on your account. Use it the next time you sign in."
      failRetry={{ label: 'TRY AGAIN FROM YOUR PROFILE', to: '/edit-profile' }}
    />
  );
}
