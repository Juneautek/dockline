// Any page can ask for sign-in without knowing how it is shown; Layout turns this into a
// trip to the login page that returns here afterwards.
export const SIGN_IN_EVENT = 'dockline:sign-in';
export const requestSignIn = () => window.dispatchEvent(new CustomEvent(SIGN_IN_EVENT));
