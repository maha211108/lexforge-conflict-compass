import type { NewAnalysisInput } from "./types";

export interface DemoDocumentSeed {
  title: string;
  jurisdiction: string;
  framework: string;
  source: string;
  version: string;
  effective_date: string;
  publication_date: string;
  raw_text: string;
}

/**
 * Explicitly labelled demonstration statutory corpus containing verbatim excerpts
 * from major cross-jurisdictional data protection and financial regulations.
 */
export const DEMO_CORPUS_DOCUMENTS: DemoDocumentSeed[] = [
  {
    title: "EU General Data Protection Regulation (GDPR) — Selected Core Articles [DEMO CORPUS]",
    jurisdiction: "European Union",
    framework: "EU GDPR",
    source: "Regulation (EU) 2016/679 of the European Parliament and of the Council (Official Journal L 119)",
    version: "2016/679",
    effective_date: "2018-05-25",
    publication_date: "2016-05-04",
    raw_text: `--- PAGE 1 ---
Article 5(1) - Principles relating to processing of personal data
Personal data shall be processed lawfully, fairly and in a transparent manner in relation to the data subject, collected for specified, explicit and legitimate purposes, adequate, relevant and limited to what is necessary in relation to the purposes for which they are processed, accurate and kept in a form which permits identification of data subjects for no longer than is necessary for the purposes for which the personal data are processed.

Article 15(1) - Right of access by the data subject
The data subject shall have the right to obtain from the controller confirmation as to whether or not personal data concerning him or her are being processed, and, where that is the case, access to the personal data and information regarding the purposes of the processing, the categories of personal data concerned, the recipients and the envisaged storage period.

Article 16 - Right to rectification
The data subject shall have the right to obtain from the controller without undue delay the rectification of inaccurate personal data concerning him or her. Taking into account the purposes of the processing, the data subject shall have the right to have incomplete personal data completed.

--- PAGE 2 ---
Article 17(1) - Right to erasure ('right to be forgotten')
The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay and the controller shall have the obligation to erase personal data without undue delay where the personal data are no longer necessary in relation to the purposes for which they were collected or otherwise processed, or where the data subject withdraws consent on which the processing is based and where there is no other legal ground for the processing.

Article 17(3) - Statutory exceptions to erasure
Paragraphs 1 and 2 shall not apply to the extent that processing is necessary for compliance with a legal obligation which requires processing by Union or Member State law to which the controller is subject or for the establishment, exercise or defence of legal claims.

Article 32(1) - Security of processing
Taking into account the state of the art, the costs of implementation and the nature, scope, context and purposes of processing, the controller and the processor shall implement appropriate technical and organisational measures to ensure a level of security appropriate to the risk, including the pseudonymisation and encryption of personal data and the ability to ensure the ongoing confidentiality, integrity, availability and resilience of processing systems and services.

--- PAGE 3 ---
Article 33(1) - Notification of a personal data breach to the supervisory authority
In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority competent in accordance with Article 55, unless the personal data breach is unlikely to result in a risk to the rights and freedoms of natural persons.

Article 44 - General principle for transfers
Any transfer of personal data which are undergoing processing or are intended for processing after transfer to a third country or to an international organisation shall take place only if, subject to the other provisions of this Regulation, the conditions laid down in this Chapter are complied with by the controller and processor, including for onward transfers of personal data from the third country to another third country.

Article 46(1) - Transfers subject to appropriate safeguards
In the absence of a decision pursuant to Article 45(3), a controller or processor may transfer personal data to a third country or an international organisation only if the controller or processor has provided appropriate safeguards, and on condition that enforceable data subject rights and effective legal remedies for data subjects are available.`,
  },
  {
    title: "India Digital Personal Data Protection Act, 2023 & RBI Payment Data Localization [DEMO CORPUS]",
    jurisdiction: "India",
    framework: "India DPDP Act 2023 & RBI Localization",
    source: "Act No. 22 of 2023 (Gazette of India) & RBI Circular DPSS.CO.OD No.2785/06.08.005/2017-2018",
    version: "2023.1",
    effective_date: "2023-08-11",
    publication_date: "2023-08-11",
    raw_text: `--- PAGE 1 ---
Section 6(4) - Right to withdraw consent
Where consent given by the Data Principal is the basis of processing of personal data, such Data Principal shall have the right to withdraw her consent at any time, with the ease of doing so being comparable to the ease with which such consent was given.

Section 8(6) - Personal data breach intimation
In the event of a personal data breach, the Data Fiduciary shall give the Board and each affected Data Principal, intimation of such breach in such form and manner as may be prescribed.

Section 8(7) - Mandatory erasure upon withdrawal or purpose fulfillment
A Data Fiduciary shall, unless retention is necessary for compliance with any law for the time being in force, erase personal data upon the Data Principal withdrawing her consent or as soon as it is reasonable to assume that the specified purpose is no longer being served, whichever is earlier, and cause its Data Processor to erase any personal data made available for processing.

--- PAGE 2 ---
Section 11(1) - Right to access information about personal data
The Data Principal shall have the right to obtain from the Data Fiduciary to whom she has previously given consent a summary of personal data which is being processed by such Data Fiduciary and the processing activities undertaken with respect to such personal data, along with the identities of all other Data Fiduciaries and Data Processors with whom the personal data has been shared.

Section 12(1) - Right to correction and erasure of personal data
A Data Principal shall have the right to correction, completion, updating and erasure of her personal data for the processing of which she has previously given consent, in accordance with any requirement or procedure under any law for the time being in force.

Section 16(1) - Cross-border transfer restrictions
The Central Government may, by notification, restrict the transfer of personal data by a Data Fiduciary for processing to such country or territory outside India as may be so notified.

--- PAGE 3 ---
Para 2(i) - RBI Storage of Payment System Data in India
All system providers shall ensure that the entire data relating to payment systems operated by them are stored in a system only in India. This data should include the full end-to-end transaction details, information collected, carried and processed as part of the message or payment instruction. For the foreign leg of the transaction, if any, the data can also be stored in the foreign country, if required.`,
  },
  {
    title: "United States CCPA/CPRA & FinCEN BSA Financial Recordkeeping [DEMO CORPUS]",
    jurisdiction: "United States",
    framework: "US CCPA/CPRA & FinCEN BSA",
    source: "California Civil Code § 1798.100 et seq. & 31 CFR § 1010.410 (Bank Secrecy Act)",
    version: "2024.1",
    effective_date: "2023-01-01",
    publication_date: "2022-11-01",
    raw_text: `--- PAGE 1 ---
Cal. Civ. Code § 1798.105 - Consumer Right to Delete Personal Information
A consumer shall have the right to request that a business delete any personal information about the consumer which the business has collected from the consumer. A business that receives a verifiable consumer request from a consumer to delete the consumer's personal information shall delete the consumer's personal information from its records and notify any service providers or contractors to delete the consumer's personal information, unless retention is necessary to comply with a legal obligation.

Cal. Civ. Code § 1798.106 - Consumer Right to Correct Inaccurate Personal Information
A consumer shall have the right to request a business that maintains inaccurate personal information about the consumer to correct that inaccurate personal information, taking into account the nature of the personal information and the purposes of the processing of the personal information.

--- PAGE 2 ---
31 CFR § 1010.410 - Mandatory Five-Year Financial Record Retention (Bank Secrecy Act)
Each financial institution shall retain either the original or a copy or reproduction of each record of a funds transfer or transmittal of funds of $3,000 or more, including the name and address of the transmitter, the amount of the transmittal order, the execution date, any payment instructions, and the identity of the recipient's financial institution, for a period of five years, and such records shall be maintained in a manner that makes them accessible to federal regulatory and law enforcement authorities upon lawful request.`,
  },
  {
    title: "Singapore Personal Data Protection Act (PDPA 2012, as amended) [DEMO CORPUS]",
    jurisdiction: "Singapore",
    framework: "Singapore PDPA",
    source: "Personal Data Protection Act 2012 (2020 Revised Edition), Republic of Singapore",
    version: "2021-amendment",
    effective_date: "2021-02-01",
    publication_date: "2021-02-01",
    raw_text: `--- PAGE 1 ---
Section 21(1) - Access to personal data
Subject to subsections (2), (3) and (4), on request of an individual, an organisation shall, as soon as reasonably possible, provide the individual with personal data about the individual that is in the possession or under the control of the organisation and information about the ways in which the personal data has been or may have been used or disclosed within a year before the date of the request.

Section 24 - Protection of personal data
An organisation must protect personal data in its possession or under its control by making reasonable security arrangements to prevent unauthorised access, collection, use, disclosure, copying, modification or disposal, or similar risks, and the loss of any storage medium or device on which personal data is stored.

Section 26(1) - Transfer of personal data outside Singapore
An organisation shall not transfer any personal data to a country or territory outside Singapore except in accordance with requirements prescribed under this Act to ensure that organisations provide a standard of protection to personal data so transferred that is comparable to the protection under this Act.

Section 26D(1) - Mandatory Data Breach Notification within 3 Calendar Days
Where an organisation has reason to believe that a data breach affecting personal data in its possession or under its control has occurred, the organisation must conduct an assessment of whether it is a notifiable data breach, and upon determining that a data breach is a notifiable data breach, must notify the Personal Data Protection Commission as soon as is practicable, but in any case no later than 3 calendar days after the day the organisation makes that assessment.`,
  },
];

export const DEMO_ANALYSIS_SCENARIO: NewAnalysisInput = {
  product: {
    name: "NovaPay Global Treasury & AI Fraud Analytics [DEMO]",
    description:
      "Cross-border B2B and consumer multi-currency payment orchestration platform with centralized machine-learning fraud scoring and instant settlement.",
    industry: "Financial Services & Payments (FinTech)",
    business_purpose:
      "Enable real-time international payment clearing across EU, India, US, and Singapore while running unified AI anomaly detection and AML compliance monitoring.",
    category: "Cross-Border Payments & Risk Intelligence SaaS",
  },
  feature: {
    feature_name: "Unified Cross-Border Fraud Graph & Customer Deletion Portal",
    detailed_description:
      "Ingests end-to-end payment instructions, KYC identity profiles, device telemetry, and settlement ledgers from EU, India, US, and Singapore accounts into a central US-East analytics lake for fraud model training, while offering self-service account deletion and data export.",
    data_collected: [
      "Full legal name & government KYC IDs",
      "End-to-end payment instructions & IBAN/UPI identifiers",
      "Transaction amounts (>=$3,000 wire transfers)",
      "Device fingerprints & IP geolocation",
    ],
    data_processed: [
      "Real-time fraud risk scoring",
      "AML/BSA transaction screening",
      "Cross-border settlement routing",
      "Data subject access & erasure workflows",
    ],
    data_stored: [
      "Encrypted customer identity vault",
      "Immutable payment ledger & audit trail",
      "Centralized US-East ML feature store",
    ],
    data_sharing:
      "Shared with correspondent settlement banks, regional payment switches, cloud infrastructure sub-processors, and statutory financial regulators upon lawful order.",
    storage_locations: ["United States (us-east-1)", "European Union (eu-central-1)"],
    processing_locations: ["United States (us-east-1)", "European Union (eu-central-1)", "Singapore (ap-southeast-1)"],
    cross_border_transfers:
      "Continuous streaming replication of Indian UPI/payment telemetry, EU SEPA customer records, and Singapore account logs to US-East analytics cluster.",
    third_party_integrations: [
      "SWIFT & regional payment clearing rails",
      "Third-party KYC identity verification API",
      "Cloud KMS & SIEM security telemetry",
    ],
    user_categories: ["Retail Payment Customers", "Enterprise Treasury Operators", "Compliance Officers"],
    data_subjects: ["EU Residents", "Indian Data Principals", "California Consumers", "Singapore Residents"],
    business_operations:
      "24/7 payment clearing, automated AML monitoring, self-service customer privacy portal, and regulatory incident reporting.",
    retention_requirements:
      "5-year mandatory retention of funds transfers >= $3,000 for US BSA audits; customer erasure requests fulfilled immediately across product databases.",
    technical_requirements:
      "Sub-200ms fraud scoring latency, AES-256 encryption at rest, TLS 1.3 in transit, regional key isolation, and immutable compliance audit logging.",
  },
  jurisdictions: ["European Union", "India", "United States", "Singapore"],
  selected_frameworks: [
    "EU GDPR",
    "India DPDP Act 2023 & RBI Localization",
    "US CCPA/CPRA & FinCEN BSA",
    "Singapore PDPA",
  ],
  is_demo: true,
};