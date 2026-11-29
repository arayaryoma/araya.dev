use std::net::IpAddr;

// From https://www.cloudflare.com/ips/ (fetched 2026-11-29); refresh them when
// Cloudflare announces a change.
const CLOUDFLARE_RANGES: &[&str] = &[
    "173.245.48.0/20",
    "103.21.244.0/22",
    "103.22.200.0/22",
    "103.31.4.0/22",
    "141.101.64.0/18",
    "108.162.192.0/18",
    "190.93.240.0/20",
    "188.114.96.0/20",
    "197.234.240.0/22",
    "198.41.128.0/17",
    "162.158.0.0/15",
    "104.16.0.0/13",
    "104.24.0.0/14",
    "172.64.0.0/13",
    "131.0.72.0/22",
    "2400:cb00::/32",
    "2606:4700::/32",
    "2803:f800::/32",
    "2405:b500::/32",
    "2405:8100::/32",
    "2a06:98c0::/29",
    "2c0f:f248::/32",
];

/// The visitor's address for a request relayed by the local reverse proxy.
///
/// ```ignore
/// let lines = ["x-forwarded-for: 203.0.113.7".to_string()];
/// let ip = client_ip(&lines, "127.0.0.1".parse().unwrap());
/// assert_eq!(ip.to_string(), "203.0.113.7");
/// ```
pub fn client_ip(header_lines: &[String], socket_peer: IpAddr) -> IpAddr {
    // The proxy appends the address it accepted the connection from, so only the
    // last entry is beyond the client's control.
    let peer = header(header_lines, "x-forwarded-for")
        .and_then(|value| value.rsplit(',').next())
        .and_then(parse_ip)
        .unwrap_or(socket_peer);

    // Anyone reaching the origin directly can set CF-Connecting-IP, so it counts
    // only when the connection really came from Cloudflare.
    if !is_cloudflare(peer) {
        return peer;
    }
    header(header_lines, "cf-connecting-ip")
        .and_then(parse_ip)
        .unwrap_or(peer)
}

fn header<'a>(lines: &'a [String], name: &str) -> Option<&'a str> {
    lines
        .iter()
        .rev()
        .filter_map(|line| line.split_once(':'))
        .find(|(key, _)| key.trim().eq_ignore_ascii_case(name))
        .map(|(_, value)| value)
}

fn parse_ip(value: &str) -> Option<IpAddr> {
    value.trim().parse::<IpAddr>().ok().map(|ip| ip.to_canonical())
}

fn is_cloudflare(ip: IpAddr) -> bool {
    CLOUDFLARE_RANGES.iter().any(|range| in_range(ip, range))
}

fn in_range(ip: IpAddr, range: &str) -> bool {
    let (network, prefix) = range.split_once('/').expect("range is CIDR");
    let network: IpAddr = network.parse().expect("range has an address");
    let prefix: u32 = prefix.parse().expect("range has a prefix length");
    match (ip, network) {
        (IpAddr::V4(ip), IpAddr::V4(network)) => {
            (u32::from(ip) ^ u32::from(network)) >> (32 - prefix) == 0
        }
        (IpAddr::V6(ip), IpAddr::V6(network)) => {
            (u128::from(ip) ^ u128::from(network)) >> (128 - prefix) == 0
        }
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn resolve(headers: &[&str]) -> String {
        let lines: Vec<String> = headers.iter().map(|line| line.to_string()).collect();
        client_ip(&lines, "127.0.0.1".parse().unwrap()).to_string()
    }

    #[test]
    fn falls_back_to_the_socket_peer() {
        assert_eq!(resolve(&[]), "127.0.0.1");
        assert_eq!(resolve(&["x-forwarded-for: garbage"]), "127.0.0.1");
    }

    #[test]
    fn ignores_forwarded_entries_chosen_by_the_client() {
        assert_eq!(
            resolve(&["x-forwarded-for: 198.51.100.1, 203.0.113.7"]),
            "203.0.113.7"
        );
        assert_eq!(
            resolve(&[
                "x-forwarded-for: 198.51.100.1",
                "x-forwarded-for: 203.0.113.7"
            ]),
            "203.0.113.7"
        );
    }

    #[test]
    fn trusts_cf_connecting_ip_only_from_cloudflare() {
        assert_eq!(
            resolve(&[
                "x-forwarded-for: 203.0.113.7",
                "cf-connecting-ip: 198.51.100.1"
            ]),
            "203.0.113.7"
        );
        assert_eq!(
            resolve(&[
                "x-forwarded-for: 172.71.0.1",
                "CF-Connecting-IP: 198.51.100.1"
            ]),
            "198.51.100.1"
        );
        assert_eq!(
            resolve(&[
                "x-forwarded-for: 2606:4700::1",
                "cf-connecting-ip: 2001:db8::1"
            ]),
            "2001:db8::1"
        );
    }

    #[test]
    fn matches_ranges_at_their_boundaries() {
        assert!(is_cloudflare("104.27.255.255".parse().unwrap()));
        assert!(!is_cloudflare("104.28.0.0".parse().unwrap()));
        assert!(is_cloudflare("2a06:98c7:ffff::".parse().unwrap()));
        assert!(!is_cloudflare("2a06:98c8::".parse().unwrap()));
    }
}
