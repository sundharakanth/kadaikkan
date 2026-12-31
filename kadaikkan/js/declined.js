// Which partner stores the visitor declined on a consent card, so the code (not the
// model) can say "you declined" instead of "did not answer". Keyed by host, for this visit.
 
const hosts = new Set();
 
export class Declined {
  /**
   * Reduce an origin or website to its host, such as "127.0.0.1:8082".
   *
   * :param value: An origin, URL or host.
   * :return: The host in lower case, or "".
   */
  static host(value) {
    return String(value || "").trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
  }
 
  /**
   * Record the visitor's answer on a consent card.
   *
   * :param info: The consent card's information (peerOrigin or host).
   * :param decision: "allow", "always" or "decline".
   */
  static note(info, decision) {
    const host = Declined.host((info && (info.peerOrigin || info.host || info.peerHost)) || "");
    if (!host) return;
    if (decision === "decline") hosts.add(host); else hosts.delete(host);
  }
 
  /**
   * Whether the visitor declined the store at this website in this visit.
   *
   * :param website: The store's website or origin.
   * :return: True when declined.
   */
  static has(website) {
    return hosts.has(Declined.host(website));
  }
 
  /** Forget every answer (for tests). */
  static clear() {
    hosts.clear();
  }
}
