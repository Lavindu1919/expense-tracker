export const validateEmail = (email) =>
  /^\S+@\S+\.\S+$/.test(email.trim()) ? null : "Enter a valid email";

export const validatePassword = (pw) =>
  pw.length >= 6 ? null : "Password must be at least 6 characters";

export const validateName = (name) =>
  name.trim().length >= 2 ? null : "Name must be at least 2 characters";