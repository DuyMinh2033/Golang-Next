import * as yup from "yup";
export const schemaChat = yup.object({
  text: yup.string().required(),
});
