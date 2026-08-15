import { useState } from "react";
import { Link } from "react-router-dom";
import { useRegister } from "../hooks/useAuth";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function RegisterPage() {
  useDocumentTitle("Create account");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const reg = useRegister();
  const submit = (e: React.FormEvent) => { e.preventDefault(); reg.mutate({ email, password, displayName }); };

  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8"><h1 className="text-3xl font-display font-bold text-gold-400">⚔️ QuestLog</h1><p className="text-slate-400 mt-2">Begin your adventure</p></div>
        <form onSubmit={submit} className="bg-surface-800 border border-surface-700 rounded-xl p-6 space-y-4">
          <div><label className="block text-sm font-medium text-slate-300 mb-1">Display Name</label><input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full bg-surface-900 border border-surface-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-gold-500" required /></div>
          <div><label className="block text-sm font-medium text-slate-300 mb-1">Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-surface-900 border border-surface-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-gold-500" required /></div>
          <div><label className="block text-sm font-medium text-slate-300 mb-1">Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} className="w-full bg-surface-900 border border-surface-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-gold-500" required /></div>
          <button type="submit" disabled={reg.isPending} className="w-full bg-gold-500 hover:bg-gold-400 text-surface-900 font-semibold py-2 rounded-lg transition-colors disabled:opacity-50">{reg.isPending ? "Creating..." : "Create Account"}</button>
          <p className="text-center text-sm text-slate-400">Already have an account? <Link to="/login" className="text-gold-400 hover:underline">Sign in</Link></p>
        </form>
      </div>
    </div>
  );
}
