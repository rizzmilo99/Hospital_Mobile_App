import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Run the MedLedger mobile app in Expo Go",
  description:
    "Step-by-step guide to run the MedLedger CarePulse Expo SDK 58 mobile app on your phone with Expo Go, connected to the hospital PostgreSQL API.",
};

const steps = [
  {
    title: "Install Expo Go on your phone",
    body: "Get Expo Go from the App Store (iOS) or Google Play (Android). Expo Go only runs the latest SDK, and this app targets Expo SDK 58.",
    code: null,
  },
  {
    title: "Install the mobile dependencies once",
    body: "The mobile app lives in the mobile/ folder of this repo and has its own package.json.",
    code: "cd mobile\nnpm install",
  },
  {
    title: "Start Metro and scan the QR code",
    body: "Android: scan inside Expo Go. iOS: scan with the Camera app and tap “Open in Expo Go”. Phone and computer must be on the same Wi-Fi. If your network isolates clients, use tunnel mode.",
    code: "cd mobile\nnpx expo start\n# or\nnpx expo start --tunnel",
  },
  {
    title: "Point the app at your hospital server",
    body: "Expo Go cannot reach localhost — on a phone, localhost is the phone itself. Open More → Hospital server in the app and set the API base URL, or set it in mobile/app.json and restart with a cleared cache.",
    code: '// mobile/app.json\n"extra": { "apiBaseUrl": "http://192.168.1.24:3000" }\n\n# restart Metro after editing\nnpx expo start -c',
  },
];

const parity = [
  ["Sign-in & clearance", "Identity picker for doctors, patients and admins with Level 1–4 clearance badges"],
  ["Patient records", "Clearance-gated charts, audited break-glass override, custom hospital schema fields, admit / update / archive"],
  ["Remote labs", "Reference-range bars, clinician interpretation, share or download the signed report, publish new results"],
  ["Joint consults", "Co-view a chart across hospitals, post peer suggestions, apply a recommendation into the official chart"],
  ["Hospital transfers", "Patient-consented retrieval with schema mapping preview, approve or decline, imported record saved to the destination DB"],
  ["Hospital schemas", "Per-hospital custom fields, clearance thresholds, departments and branded app names"],
];

export default function MobileGuidePage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="bg-[#0F172A] text-white">
        <div className="mx-auto max-w-5xl px-6 py-10">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-lg">
                ✚
              </span>
              <div>
                <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.18em] text-teal-300">
                  MedLedger Network
                </p>
                <p className="text-sm font-bold">CarePulse mobile guide</p>
              </div>
            </div>
            <Link
              href="/"
              className="rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:bg-white/20"
            >
              ← Back to the clinical workstation
            </Link>
          </div>

          <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-[11px] font-bold text-teal-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            EXPO SDK 58 · WORKS IN EXPO GO · SAME POSTGRES API
          </div>
          <h1 className="mt-4 max-w-3xl font-heading text-3xl font-bold leading-tight sm:text-4xl">
            Run the hospital app on your phone in Expo Go
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
            The <span className="font-semibold text-white">mobile/</span> workspace is a React
            Native rebuild of this exact product: clearance-gated records, remote lab downloads,
            joint doctor consults, patient-consented inter-hospital transfers and per-hospital
            database schemas. It calls the same API routes you are using on the web.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <section className="grid gap-4 sm:grid-cols-2">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-xs font-bold text-white">
                  {index + 1}
                </span>
                <h2 className="text-sm font-bold text-slate-900">{step.title}</h2>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600">{step.body}</p>
              {step.code ? (
                <pre className="font-mono-code mt-4 overflow-x-auto rounded-xl bg-slate-900 p-4 text-[11px] leading-relaxed text-teal-200">
                  {step.code}
                </pre>
              ) : null}
            </div>
          ))}
        </section>

        <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <h2 className="text-sm font-bold text-amber-950">Why localhost will not work</h2>
          <p className="mt-2 text-xs leading-relaxed text-amber-900">
            Expo Go runs the JavaScript on your phone, so a request to{" "}
            <code className="font-mono-code rounded bg-white px-1 py-0.5">http://localhost:3000</code>{" "}
            is a request to the phone. Use your computer&apos;s LAN IP while developing (
            <code className="font-mono-code rounded bg-white px-1 py-0.5">
              http://192.168.1.24:3000
            </code>
            ) or deploy this web app to any public host. The sandbox preview URL shown in this
            environment is token-protected, so phones get a 403 unless you copy the access token
            into <code className="font-mono-code rounded bg-white px-1 py-0.5">expo.extra.apiToken</code>.
            If the server cannot be reached, the app falls back to its bundled demo snapshot so every
            screen still works offline and the header pill switches to “Demo”.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Feature parity with the web workstation
          </h2>
          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3 font-bold">Mobile screen</th>
                  <th className="px-5 py-3 font-bold">What it does</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parity.map(([screen, detail]) => (
                  <tr key={screen}>
                    <td className="w-44 px-5 py-3 font-bold text-slate-900">{screen}</td>
                    <td className="px-5 py-3 leading-relaxed text-slate-600">{detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-bold text-slate-900">Project layout</h2>
            <pre className="font-mono-code mt-3 overflow-x-auto rounded-xl bg-slate-50 p-4 text-[11px] leading-relaxed text-slate-700">
              {`mobile/
  App.tsx            app shell + tab bar
  app.json           Expo config & apiBaseUrl
  src/api.ts         API client
  src/store.tsx      session, clearance, sync
  src/demoData.ts    offline snapshot
  src/screens/       SignIn, Home, Records,
                     Labs, Consults, Transfers,
                     Schema, More`}
            </pre>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-sm font-bold text-slate-900">Troubleshooting</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li>
                <span className="font-semibold text-slate-900">Incompatible Expo Go:</span> update
                Expo Go from the store; this app targets SDK 58.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Network request failed:</span> open
                the API URL in your phone browser, then update it in More.
              </li>
              <li>
                <span className="font-semibold text-slate-900">Stale bundle:</span> restart Metro
                with <code className="font-mono-code">npx expo start -c</code>.
              </li>
              <li>
                <span className="font-semibold text-slate-900">QR code won&apos;t scan:</span> use{" "}
                <code className="font-mono-code">npx expo start --tunnel</code>.
              </li>
            </ul>
          </div>
        </section>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 p-6 text-white">
          <div>
            <p className="text-sm font-bold">Ready to test the whole flow on your phone?</p>
            <p className="mt-1 text-xs text-slate-300">
              Sign in as Amara Okafor (patient) to approve the pending Mercy General transfer, then
              as Dr. Julian Brooks (Level 2) to see the restricted chart stay locked.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-500"
          >
            Open the hospital network
          </Link>
        </div>
      </main>
    </div>
  );
}
