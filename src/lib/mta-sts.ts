/** The host that serves the MTA-STS policy (RFC 8461) for `nshipster.com`. */
export const MTA_STS_HOST = "mta-sts.nshipster.com";

/** The path of the MTA-STS policy on `MTA_STS_HOST`. */
export const MTA_STS_PATH = "/.well-known/mta-sts.txt";

/**
 * The MTA-STS policy (RFC 8461) for mail to `nshipster.com`, which Google Workspace receives.
 * Each line ends with CRLF, as the RFC requires.
 *
 * If the mail provider or its MX hosts change, update this policy first,
 * then change the `id` in the `_mta-sts.nshipster.com` TXT record,
 * and change the MX records only after `max_age` seconds.
 * Senders cache an `enforce` policy for `max_age` seconds
 * and refuse to deliver to MX hosts that it doesn't list.
 */
export const MTA_STS_POLICY = [
  "version: STSv1",
  "mode: enforce",
  "mx: aspmx.l.google.com",
  "mx: *.aspmx.l.google.com",
  "max_age: 86400",
  "",
].join("\r\n");
