import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { FEATURE_CLAIMS } from '../lib/features.ts';
import { navigate } from '../lib/router.ts';

export function FeaturesPage() {
  const builtCount = FEATURE_CLAIMS.filter((f) => f.status === 'Built').length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-slate-200 pb-6">
        <div className="text-xs text-slate-500">
          BidPilot AI · Published Feature Claims ({builtCount}/{FEATURE_CLAIMS.length} Built)
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Feature Claims & Verification Steps
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Every feature claim below is directly testable in the browser with synthetic data. Anything incomplete or unverified is labeled honestly as Not built.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Feature Claim</th>
                <th className="py-3 px-4">Where</th>
                <th className="py-3 px-4">Do</th>
                <th className="py-3 px-4">See</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {FEATURE_CLAIMS.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50 align-top">
                  <td className="py-3.5 px-4 font-mono text-xs font-bold text-indigo-600 whitespace-nowrap">
                    {f.id}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                    {f.title}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {f.where}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700 min-w-[200px]">
                    {f.action}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700 min-w-[220px]">
                    {f.expected}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        f.status === 'Built' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {f.status === 'Built' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {f.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <a
                      href={f.where}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(f.where);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      Open
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-slate-100 border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-semibold text-slate-900">
            Want to inspect deterministic rule proofs?
          </div>
          <p className="text-xs text-slate-600">
            Run T1–T8 directly against isolated copies of the production rules engine and export the JSON report.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/audit')}
          className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          Go to /audit
        </button>
      </div>
    </div>
  );
}
