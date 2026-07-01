import { loginAction } from "@/app/actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="text-maverick-gold font-black text-2xl tracking-tight">
            MAVERICK FC
          </div>
          <p className="text-sm text-gray-400 mt-1">
            Private beta. Managers only.
          </p>
        </div>
        <form action={loginAction} className="space-y-4">
          <input
            type="password"
            name="passcode"
            placeholder="Passcode"
            className="input"
            autoFocus
            required
          />
          {error && (
            <p className="text-sm text-red-400">Wrong passcode. Try again.</p>
          )}
          <button type="submit" className="btn-primary w-full">
            Enter the dugout
          </button>
        </form>
      </div>
    </div>
  );
}
