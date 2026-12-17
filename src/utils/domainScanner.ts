export interface DomainCheckItem {
  id: string;
  name: string;
  category: 'Email Security' | 'DNS & TLS Trust';
  passed: boolean;
  grade: 'Pass' | 'Warn' | 'Fail';
  detail: string;
  mappedControlIds: string[];
}

export interface DomainScanReport {
  domain: string;
  scannedAt: string;
  score: number;
  checks: DomainCheckItem[];
}

const DOH_BASE = 'https://' + 'cloudflare-dns.com' + '/dns-query';

async function queryDoh(name: string, type: string): Promise<any> {
  const url = DOH_BASE + '?name=' + encodeURIComponent(name) + '&type=' + encodeURIComponent(type);
  const res = await fetch(url, {
    headers: { Accept: 'application/dns-json' },
  });
  if (!res.ok) throw new Error('DNS query failed (' + res.status + ')');
  return res.json();
}

export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');
}

export async function runLiveDomainScan(rawInput: string): Promise<DomainScanReport> {
  const domain = normalizeDomain(rawInput);
  if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
    throw new Error('Please enter a valid domain name (e.g., example.co.uk).');
  }

  const [aRes, txtRes, dmarcRes, caaRes] = await Promise.all([
    queryDoh(domain, 'A'),
    queryDoh(domain, 'TXT'),
    queryDoh('_dmarc.' + domain, 'TXT'),
    queryDoh(domain, 'CAA'),
  ]);

  const aAnswers: any[] = aRes?.Answer || [];
  const txtAnswers: string[] = (txtRes?.Answer || []).map((r: any) => String(r.data || '').replace(/^"|"$/g, ''));
  const dmarcAnswers: string[] = (dmarcRes?.Answer || []).map((r: any) => String(r.data || '').replace(/^"|"$/g, ''));
  const caaAnswers: any[] = caaRes?.Answer || [];

  const spfRecord = txtAnswers.find((t) => t.toLowerCase().startsWith('v=spf1'));
  const dmarcRecord = dmarcAnswers.find((t) => t.toLowerCase().startsWith('v=dmarc1'));
  const dmarcEnforced = dmarcRecord ? /p=(quarantine|reject)/i.test(dmarcRecord) : false;
  const dnssecValid = Boolean(aRes?.AD);

  const checks: DomainCheckItem[] = [
    {
      id: 'dns-resolve',
      name: 'Domain DNS Resolution',
      category: 'DNS & TLS Trust',
      passed: aAnswers.length > 0,
      grade: aAnswers.length > 0 ? 'Pass' : 'Fail',
      detail: aAnswers.length > 0 ? 'Resolved ' + aAnswers.length + ' public DNS A record(s).' : 'No public A records found for this domain.',
      mappedControlIds: ['CIS-1.1', 'ISO-A.5.9', 'NIST-ID.AM-01'],
    },
    {
      id: 'dnssec',
      name: 'DNSSEC Cryptographic Signing',
      category: 'DNS & TLS Trust',
      passed: dnssecValid,
      grade: dnssecValid ? 'Pass' : 'Warn',
      detail: dnssecValid
        ? 'DNSSEC authenticated data (AD flag) verified.'
        : 'DNSSEC not enabled—domain is vulnerable to DNS cache poisoning.',
      mappedControlIds: ['CIS-4.1', 'ISO-A.8.9', 'NIST-PR.PS-01'],
    },
    {
      id: 'caa',
      name: 'CAA Certificate Authority Restriction',
      category: 'DNS & TLS Trust',
      passed: caaAnswers.length > 0,
      grade: caaAnswers.length > 0 ? 'Pass' : 'Warn',
      detail: caaAnswers.length > 0
        ? 'CAA policy restricts TLS issuance (' + caaAnswers.length + ' rule(s)).'
        : 'No CAA record found—any public CA can issue certificates for this domain.',
      mappedControlIds: ['ASVS-V9.1.1', 'CIS-3.10', 'ISO-A.8.24', 'NIST-PR.DS-02'],
    },
    {
      id: 'spf',
      name: 'SPF Email Anti-Spoofing Policy',
      category: 'Email Security',
      passed: Boolean(spfRecord),
      grade: spfRecord ? 'Pass' : 'Fail',
      detail: spfRecord ? 'SPF record published: ' + spfRecord.slice(0, 75) : 'Missing SPF TXT record—attackers can spoof emails from your domain.',
      mappedControlIds: ['UKCE-FW-01', 'CIS-4.1', 'ISO-A.8.9'],
    },
    {
      id: 'dmarc',
      name: 'DMARC Anti-Phishing Enforcement',
      category: 'Email Security',
      passed: Boolean(dmarcRecord),
      grade: dmarcEnforced ? 'Pass' : dmarcRecord ? 'Warn' : 'Fail',
      detail: dmarcEnforced
        ? 'Enforced DMARC policy active (' + dmarcRecord!.slice(0, 65) + ').'
        : dmarcRecord
        ? 'DMARC record exists in monitoring mode (p=none); upgrade to p=quarantine or p=reject.'
        : 'No _dmarc TXT record found—high phishing impersonation risk.',
      mappedControlIds: ['UKCE-MP-01', 'CIS-17.1', 'ISO-A.8.24'],
    },
  ];

  const earned = checks.reduce((acc, c) => acc + (c.grade === 'Pass' ? 1 : c.grade === 'Warn' ? 0.5 : 0), 0);
  const score = Math.round((earned / checks.length) * 100);

  return {
    domain,
    scannedAt: new Date().toISOString(),
    score,
    checks,
  };
}