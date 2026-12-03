// Who runs this copy of Dockline. The code is shared; the person or business answering for a site is not, so it comes from
// the server's settings and never from the source. The Terms and Privacy pages show it.
export interface Operator {
  name: string;
  email: string;
  location: string | null; // city, state or country: where the operator is based, if they choose to say
}

const plain = (v: string | undefined, max: number) => {
  const s = (v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return s && s.length <= max ? s : '';
};

// Both a name and a working-looking address, or nothing: half a contact is not one.
export function operatorFromEnv(env: Record<string, string | undefined> = process.env): Operator | null {
  const name = plain(env.OPERATOR_NAME, 120);
  const email = plain(env.OPERATOR_EMAIL, 254);
  if (!name || !/^[^\s@<>"]+@[^\s@<>"]+\.[A-Za-z]{2,}$/.test(email)) return null;
  return { name, email, location: plain(env.OPERATOR_LOCATION, 120) || null };
}
