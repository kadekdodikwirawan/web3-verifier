const extractEvmError = (error: any): string => {
  if (error?.reason) return error.reason; // ethers v6
  if (error?.error?.message) return error.error.message;
  if (error?.message) return error.message;

  return "Unknown error";
};
export { extractEvmError };