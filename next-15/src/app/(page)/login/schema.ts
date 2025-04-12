import * as yup from "yup";
export const schemaLogin = yup.object({
    email: yup.string().email("Email invalid").required("Email is required"),
    password: yup
      .string()
      .min(8, "Password must be at least 8 characters")
      .required("Password is required"),
  });