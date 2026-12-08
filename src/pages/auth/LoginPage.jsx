import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Eye, EyeOff, Lock, Mail, MapPinned, ShieldCheck, Truck, Wrench } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button';
import { FormField, Input } from '../../components/ui/FormField';
import AmbientBackground from '../../components/cinematic/AmbientBackground';
import { clearAuthError, login } from '../../features/auth/authSlice';
import { prefetchPages } from '../../routes/prefetch';
import { EASE_OUT, SPRING_SOFT, staggerContainer } from '../../utils/motion';

// Shown only in development (`npm run dev`) to speed up testing the seeded demo accounts.
const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'superadmin@fleet.local', password: 'Admin@12345' },
  { label: 'Company Admin', email: 'admin@fleet.local', password: 'Demo@12345' },
  { label: 'Fleet Manager', email: 'manager@fleet.local', password: 'Demo@12345' },
  { label: 'Dispatcher', email: 'dispatcher@fleet.local', password: 'Demo@12345' },
  { label: 'Driver', email: 'driver@fleet.local', password: 'Demo@12345' },
  { label: 'Accountant', email: 'accountant@fleet.local', password: 'Demo@12345' },
  { label: 'Maintenance', email: 'maintenance@fleet.local', password: 'Demo@12345' },
];

const FEATURES = [
  { icon: Truck, title: 'Fleet & drivers', text: 'Vehicles, drivers and availability in one view' },
  { icon: MapPinned, title: 'Trip workflow', text: 'From request and assignment to closure' },
  { icon: Wrench, title: 'Maintenance', text: 'Service schedules and work orders' },
  { icon: ShieldCheck, title: 'Role-based access', text: 'The right tools for every team' },
];

const rise = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE_OUT } },
};

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loginLoading, error } = useSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({ defaultValues: { email: '', password: '' } });

  useEffect(() => () => dispatch(clearAuthError()), [dispatch]);

  // Download the dashboard while the user types, so it assembles instantly after sign-in.
  useEffect(() => {
    const id = setTimeout(prefetchPages, 600);
    return () => clearTimeout(id);
  }, []);

  const onSubmit = async (values) => {
    const result = await dispatch(login(values));
    if (login.fulfilled.match(result)) {
      toast.success(`Welcome back, ${result.payload.name}`);
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
    }
  };

  const fillDemo = (account) => {
    setValue('email', account.email, { shouldValidate: true });
    setValue('password', account.password, { shouldValidate: true });
  };

  return (
    <div className="relative flex min-h-screen items-center">
      <AmbientBackground sculptureOpacity={0.85} />

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-16">
        {/* Brand / story */}
        <motion.div
          variants={staggerContainer}
          custom={{ delay: 0.2, stagger: 0.09 }}
          initial="hidden"
          animate="show"
          className="hidden lg:block"
        >
          <motion.div variants={rise} className="mb-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/25 to-accent-2/25 shadow-[0_0_40px_-8px_rgba(56,189,248,0.7)]">
              <Truck className="h-6 w-6 text-sky-200" />
            </div>
            <div>
              <p className="font-display text-xl font-semibold text-ink">FleetPro</p>
              <p className="text-[10px] tracking-[0.22em] text-muted uppercase">Fleet Management</p>
            </div>
          </motion.div>

          <motion.p variants={rise} className="mb-3 text-xs font-semibold tracking-[0.22em] text-accent uppercase">
            Fleet operations platform
          </motion.p>
          <motion.h1 variants={rise} className="font-display text-5xl leading-[1.08] font-semibold tracking-tight text-ink">
            Command your entire fleet{' '}
            <span className="bg-gradient-to-r from-sky-300 via-sky-400 to-indigo-400 bg-clip-text text-transparent">from one place.</span>
          </motion.h1>
          <motion.p variants={rise} className="mt-5 max-w-md text-base leading-relaxed text-muted">
            Plan trips, track vehicle readiness, control expenses and stay ahead of maintenance and document expiry.
          </motion.p>

          <div className="mt-10 grid grid-cols-2 gap-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <motion.div
                key={title}
                variants={rise}
                className="rounded-2xl border border-line bg-surface/60 p-4 backdrop-blur-sm transition-colors hover:border-line-strong"
              >
                <Icon className="mb-3 h-5 w-5 text-accent" />
                <p className="text-sm font-medium text-ink">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{text}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Login card */}
        <motion.div
          initial={{ opacity: 0, y: 40, rotateX: 12, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
          transition={{ ...SPRING_SOFT, delay: 0.35 }}
          className="mx-auto w-full max-w-md [perspective:1200px]"
        >
          <div className="relative">
            {/* Light bloom behind the card */}
            <div className="absolute -inset-8 -z-10 rounded-[40px] bg-gradient-to-br from-accent/20 via-transparent to-accent-2/20 blur-3xl" />

            <div className="edge-light rounded-3xl border border-line-strong bg-gradient-to-b from-elevated/45 to-surface/55 p-7 shadow-[0_40px_80px_-24px_rgba(0,0,0,0.9)] backdrop-blur-md sm:p-9">
              <div className="mb-8 flex items-center gap-2.5 lg:hidden">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent/30 bg-accent/15">
                  <Truck className="h-5 w-5 text-sky-200" />
                </div>
                <span className="font-display text-lg font-semibold text-ink">FleetPro</span>
              </div>

              <h2 className="font-display text-2xl font-semibold text-ink">Sign in</h2>
              <p className="mt-1.5 text-sm text-muted">Enter your credentials to access your dashboard.</p>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ opacity: 1, height: 'auto', marginTop: 24 }}
                    exit={{ opacity: 0, height: 0, marginTop: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-start gap-2 rounded-xl border border-red-400/25 bg-red-400/10 px-3 py-2.5 text-sm text-red-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      {error}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
                <FormField label="Email address" htmlFor="email" error={errors.email?.message}>
                  <div className="group relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-faint transition-colors group-focus-within:text-accent" />
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@company.com"
                      className="pl-10"
                      error={errors.email}
                      {...register('email', {
                        required: 'Email is required',
                        pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
                      })}
                    />
                  </div>
                </FormField>

                <FormField label="Password" htmlFor="password" error={errors.password?.message}>
                  <div className="group relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-faint transition-colors group-focus-within:text-accent" />
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="pr-10 pl-10"
                      error={errors.password}
                      {...register('password', { required: 'Password is required' })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-faint transition-colors hover:text-ink"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </FormField>

                <Button type="submit" size="lg" className="w-full" loading={loginLoading}>
                  Sign in to Dashboard
                </Button>
              </form>

        {(import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO_ACCOUNTS === "true") && (
                <div className="mt-8 border-t border-line pt-5">
                  <p className="mb-3 text-[10px] font-semibold tracking-[0.18em] text-faint uppercase">Demo accounts · development only</p>
                  <div className="flex flex-wrap gap-1.5">
                    {DEMO_ACCOUNTS.map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        onClick={() => fillDemo(acc)}
                        className="rounded-lg border border-line bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-accent/40 hover:bg-accent/10 hover:text-sky-200"
                      >
                        {acc.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
