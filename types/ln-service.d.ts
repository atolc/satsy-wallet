declare module 'ln-service' {
  export function authenticatedLndGrpc(args: {
    socket: string
    cert: string
    macaroon: string
  }): { lnd: unknown }
}
