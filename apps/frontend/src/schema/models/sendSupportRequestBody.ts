
export type SendSupportRequestBody = {
  email: string;
  /**
     * @minLength 1
     * @maxLength 500
     */
  message: string;
};
