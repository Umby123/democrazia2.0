export type NameParts = {
  firstName?: string | null;
  lastName?: string | null;
};

export function publicDisplayName(user: NameParts | null | undefined) {
  const firstName = user?.firstName?.trim();
  const lastName = user?.lastName?.trim();

  if (firstName && lastName) {
    return `${firstName} ${lastName.charAt(0).toUpperCase()}.`;
  }
  if (firstName) {
    return firstName;
  }
  return "Cittadino";
}
