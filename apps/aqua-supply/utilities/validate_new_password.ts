interface passwordValidation {
  lengthOk: boolean;
  uppercaseOk: boolean;
  numberOk: boolean;
}

export function validate_new_password(newPassword: string): passwordValidation {
  return {
    lengthOk: newPassword.length >= 8,
    uppercaseOk: /[A-Z]/.test(newPassword),
    numberOk: /[0-9]/.test(newPassword),
  };
}