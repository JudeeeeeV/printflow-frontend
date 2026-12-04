import React from 'react';
import { Link } from 'react-router-dom';

/** Must match ORDER_FILE_RETENTION_DAYS in the API (NFR-PRIV-01). */
const FILE_RETENTION_DAYS = 30;
const CONTACT_EMAIL = 'printflow@gmail.com';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <section className="mt-8">
        <h2 className="text-lg font-bold text-carbon-gray-100">{title}</h2>
        <div className="mt-2 space-y-3 text-base leading-relaxed text-gray-700 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">{children}</div>
    </section>
);

export const PrivacyPage: React.FC = () => (
    <main className="min-h-screen bg-carbon-gray-10 px-4 py-6 font-sans sm:py-10">
        <article className="mx-auto max-w-2xl border border-gray-200 border-t-4 border-t-carbon-blue-60 bg-white px-5 py-7 sm:px-10 sm:py-10">
            <h1 className="text-2xl font-black tracking-tight text-carbon-gray-100">Privacy notice</h1>
            <p className="mt-1 text-sm text-gray-500">Effective 4 December 2026</p>
            <p className="mt-4 text-base leading-relaxed text-gray-700">
                PrintFlow lets students send documents to print shops. This notice explains what personal data we
                keep, why, and for how long, under the Data Privacy Act of 2012 (Republic Act No. 10173).
            </p>

            <Section title="What we collect">
                <ul>
                    <li><strong>Your account:</strong> name, email address and account type. If you sign in with Microsoft, we get your name and email address from your school account.</li>
                    <li><strong>Your orders:</strong> the documents you upload, print settings, price, and the history of each order.</li>
                    <li><strong>Payments:</strong> the GCash receipt images and reference numbers you submit, and any dispute or refund reason.</li>
                    <li><strong>Print shops:</strong> business permit, shop details and location, photo, and GCash number and QR code.</li>
                    <li><strong>Your location:</strong> only if you ask for walking directions to a shop and allow it in your browser. We do not store it.</li>
                </ul>
            </Section>

            <Section title="Why we use it">
                <p>
                    We use this data to create your account, print your documents, confirm payments, settle disputes,
                    and keep PrintFlow secure. We do not sell it or use it for advertising.
                </p>
            </Section>

            <Section title="Who can see it">
                <ul>
                    <li><strong>The print shop you order from</strong> sees your name, your document, and that order’s settings and receipts. Other shops and other students cannot see them.</li>
                    <li><strong>PrintFlow administrators</strong> review print shop applications and payment disputes.</li>
                    <li><strong>Services that run PrintFlow:</strong> Supabase stores the database and files, Render hosts the website, Microsoft handles school sign-in, and Cloudflare checks that you are not a robot. Some of them process data outside the Philippines.</li>
                    <li><strong>Map services:</strong> OpenFreeMap provides the maps. If you ask for directions, your location is sent to the OpenStreetMap routing service.</li>
                </ul>
            </Section>

            <Section title="How long we keep it">
                <ul>
                    <li>
                        <strong>Documents and receipts are deleted {FILE_RETENTION_DAYS} days after an order closes.</strong>{' '}
                        An order closes when it is completed, cancelled, rejected or expired. The {FILE_RETENTION_DAYS} days
                        start from the last activity on the order.
                    </li>
                    <li>If a payment is still being reviewed, disputed or refunded, its files are kept until that is settled.</li>
                    <li>A draft and its document stay until you delete the draft or submit it.</li>
                    <li>The order record stays for reporting, without its files. It includes the price, settings, payment reference and dates.</li>
                    <li>Your account details stay while you have an account.</li>
                </ul>
            </Section>

            <Section title="How we protect it">
                <p>
                    Connections to PrintFlow are encrypted. Uploaded files are private and open only through links that
                    expire after a few minutes. Each order records who made a decision on it and when.
                </p>
            </Section>

            <Section title="Your rights">
                <p>
                    You can ask to see, correct or get a copy of your personal data, object to how we use it, or ask us
                    to delete or block it. You can also complain to the National Privacy Commission at privacy.gov.ph.
                </p>
                <p>
                    To make a request, email the PrintFlow team at{' '}
                    <a className="font-semibold text-carbon-blue-60 underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
                </p>
            </Section>

            <Link to="/auth" className="mt-10 inline-flex min-h-11 items-center font-semibold text-carbon-blue-60 hover:text-carbon-blue-70">
                Back to PrintFlow
            </Link>
        </article>
    </main>
);
