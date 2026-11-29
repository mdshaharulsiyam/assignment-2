export type TErrorDetail = {
  field: string;
  message: string;
};

class AppError extends Error {
  statusCode: number;
  errors?: TErrorDetail[];

  constructor(statusCode: number, message: string, errors?: TErrorDetail[]) {
    super(message);
    this.statusCode = statusCode;
    if (errors) {
      this.errors = errors;
    }
  }
}

export default AppError;
