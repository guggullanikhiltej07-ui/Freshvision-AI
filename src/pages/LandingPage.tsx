import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  Eye,
  FileText,
  ScanLine,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { extractApiError } from '../services/api.ts';
import { BrandMark } from '../components/BrandMark.tsx';

const HERO_IMAGE = '/src/assets/images/hero_produce_scan_1797615100743.jpg';
const SAMPLE_APPLE = '/src/assets/images/sample_fresh_apple_1797615100327.jpg';
const SAMPLE_BANANA = '/src/assets/images/sample_rotten_banana_1797615099958.jpg';
const SAMPLE_TOMATO = '/src/assets/images/sample_fresh_tomato_1797615101894.jpg';
const SAMPLE_ORANGE = '/src/assets/images/sample_rotten_orange_1797615099328.jpg';

const SAMPLE_SHOWCASE = [
  { name: 'Honeycrisp Apple', status: 'Fresh', conf: '97.4%', img: SAMPLE_APPLE, note: '95 kcal · 0.5 g protein · Vit C' },
  { name: 'Cavendish Banana', status: 'Rotten', conf: '95.8%', img: SAMPLE_BANANA, note: '105 kcal ref · Vit B6 · Discard' },
  { name: 'Vine Tomato', status: 'Fresh', conf: '96.2%', img: SAMPLE_TOMATO, note: '22 kcal · 1.1 g protein · Lycopene' },
  { name: 'Navel Orange', status: 'Rotten', conf: '98.9%', img: SAMPLE_ORANGE, note: '66 kcal ref · Vit C · Spoiled' },
];

export function LandingPage() {
  const { isAuthenticated, enterDemo, isBusy } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const handleStartInspection = async () => {
    if (isAuthenticated) {
      navigate('/inspect');
      return;
    }
    try {
      await enterDemo();
      navigate('/inspect');
    } catch (err) {
      notify(extractApiError(err, 'Could not start inspection workspace.'), 'error');
      navigate('/auth');
    }
  };

  return (
    <div id="home" className="min-h-screen bg-[#F8FAF7] text-[#1F2937]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8E0] bg-[#F8FAF7]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6">
          <Link to="/" aria-label="FreshVision AI" className="whitespace-nowrap shrink-0">
            <BrandMark />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-7 text-sm font-medium text-[#4B5A50] md:flex">
            <a href="#home" className="whitespace-nowrap shrink-0 transition-colors hover:text-[#166534]">
              Home
            </a>
            <a href="#features" className="whitespace-nowrap shrink-0 transition-colors hover:text-[#166534]">
              Features
            </a>
            <a href="#how-it-works" className="whitespace-nowrap shrink-0 transition-colors hover:text-[#166534]">
              How It Works
            </a>
            <a href="#about" className="whitespace-nowrap shrink-0 transition-colors hover:text-[#166534]">
              About
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <Link
              to={isAuthenticated ? '/dashboard' : '/auth'}
              className="whitespace-nowrap shrink-0 rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D]"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Login'}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-[1200px] px-4 pb-16 pt-12 sm:px-6 lg:pb-24 lg:pt-16">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-wide text-[#166534]">
                Computer vision quality assurance · Real-time camera & image uploads
              </p>
              <h1
                className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-[#1F2937]"
                style={{ textWrap: 'balance' }}
              >
                Smart Food Inspection Powered by Artificial Intelligence
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4B5A50]">
                Detect freshness, identify spoiled produce, and analyze calories, protein, fiber, vitamins, and minerals with AI.
                Inspect photos or live camera feeds with Grad-CAM visual explanations and downloadable reports.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
                <button
                  type="button"
                  onClick={handleStartInspection}
                  disabled={isBusy}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#166534] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#14532D] disabled:opacity-60"
                >
                  <ScanLine className="h-4 w-4" aria-hidden="true" />
                  <span>{isBusy ? 'Opening...' : 'Start Inspection'}</span>
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#D4DDD1] bg-white px-6 py-3 text-sm font-semibold text-[#1F2937] transition-colors hover:bg-[#EDF2EA]"
                >
                  <span>Explore Features</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Hero Produce Photo with subtle AI scan overlay */}
            <div className="flex lg:col-span-6">
              <div className="relative flex w-full overflow-hidden rounded-2xl border border-[#E2E8E0] bg-white">
                <img
                  src={HERO_IMAGE}
                  alt="Assortment of fresh apples, tomatoes, bananas, broccoli, and oranges ready for AI quality inspection"
                  referrerPolicy="no-referrer"
                  className="h-full min-h-[300px] w-full object-cover"
                />
                {/* Crisp subtle AI inspection viewfinder overlay */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14532D]/35 via-transparent to-transparent" />
                <div className="fv-scan-track pointer-events-none absolute inset-6 rounded-xl border border-[#22C55E]/35 sm:inset-8">
                  <span className="absolute left-0 top-0 h-7 w-7 rounded-tl-xl border-l-2 border-t-2 border-[#A3E635]" />
                  <span className="absolute right-0 top-0 h-7 w-7 rounded-tr-xl border-r-2 border-t-2 border-[#A3E635]" />
                  <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-xl border-b-2 border-l-2 border-[#A3E635]" />
                  <span className="absolute bottom-0 right-0 h-7 w-7 rounded-br-xl border-b-2 border-r-2 border-[#A3E635]" />
                  <div className="fv-scan-beam">
                    <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-[#A3E635] to-transparent" />
                  </div>
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs font-medium text-white">
                  <span className="rounded-md bg-[#14532D]/85 px-2.5 py-1 backdrop-blur-sm">
                    Fresh · Apples, Tomatoes, Broccoli
                  </span>
                  <span className="hidden rounded-md bg-[#14532D]/85 px-2.5 py-1 font-mono tabular-nums backdrop-blur-sm sm:inline">
                    Grad-CAM Ready
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Sample Reference Strip directly beneath hero */}
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SAMPLE_SHOWCASE.map((item) => {
              const isFresh = item.status === 'Fresh';
              return (
                <div
                  key={item.name}
                  className="overflow-hidden rounded-xl border border-[#E2E8E0] bg-white transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F4F7F2]">
                    <img
                      src={item.img}
                      alt={`${item.status} ${item.name}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-sm font-semibold text-[#1F2937]">{item.name}</h3>
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          isFresh ? 'text-[#15803D]' : 'text-[#DC2626]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#526058]">
                      {item.note} · <span className="font-mono tabular-nums">{item.conf}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Features Asymmetric Bento Section */}
        <section id="features" className="border-t border-[#E2E8E0] bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#166534]">Platform Capabilities</p>
              <h2
                className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1F2937]"
                style={{ textWrap: 'balance' }}
              >
                Built for transparent, repeatable produce grading
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#526058]">
                Every scan classifies the produce type, returns a calibrated freshness score, highlights visual evidence on the image itself, and exports audit-ready documentation.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-6">
              {/* Large marquee capability */}
              <div className="rounded-xl border border-[#E2E8E0] bg-[#F8FAF7] p-7 md:col-span-4">
                <ShieldCheck className="h-6 w-6 text-[#166534]" aria-hidden="true" />
                <h3 className="mt-4 font-display text-xl font-semibold text-[#1F2937]">
                  01. AI-Based Freshness Detection
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#4B5A50]">
                  Classify fruits and vegetables as Fresh or Rotten directly from high-resolution uploads or live rear/front camera captures. Surface mold, bruising, stem decay, and loss of turgor are evaluated with real vision inference rather than heuristic guesses.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8E0] bg-white p-7 md:col-span-2">
                <ScanLine className="h-6 w-6 text-[#166534]" aria-hidden="true" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#1F2937]">
                  02. Produce Recognition
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5A50]">
                  Automatically identifies specific varieties including apples, bananas, oranges, tomatoes, potatoes, leafy greens, and citrus.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8E0] bg-white p-7 md:col-span-2">
                <Eye className="h-6 w-6 text-[#166534]" aria-hidden="true" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#1F2937]">
                  03. Grad-CAM Explanations
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5A50]">
                  Side-by-side thermal activation overlays pinpoint the exact spots and textures that influenced every classification.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8E0] bg-white p-7 md:col-span-2">
                <BarChart3 className="h-6 w-6 text-[#166534]" aria-hidden="true" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#1F2937]">
                  04. Confidence Score Analysis
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5A50]">
                  Track certainty percentages across individual items, produce categories, and rolling weekly quality trends.
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8E0] bg-white p-7 md:col-span-2">
                <FileText className="h-6 w-6 text-[#166534]" aria-hidden="true" />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#1F2937]">
                  05. Nutrition & PDF/CSV Reports
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5A50]">
                  Break down protein, carbs, fiber, calories, vitamins, and minerals, then export PDF and CSV reports with embedded photos.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-[#E2E8E0] bg-[#F8FAF7] py-16 lg:py-24">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-[#166534]">Inspection Workflow</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1F2937]">
                Three steps from photo to quality decision
              </h2>
            </div>

            <div className="mt-10 grid gap-8 md:grid-cols-3">
              <div className="border-t border-[#D4DDD1] pt-6">
                <div className="flex items-center gap-3">
                  <UploadCloud className="h-5 w-5 text-[#166534]" aria-hidden="true" />
                  <span className="font-mono text-xs font-medium text-[#526058]">Step 01</span>
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#1F2937]">
                  Upload or scan an image
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5A50]">
                  Drag and drop a JPG or PNG photo, or open the live camera scanner to capture produce directly from a webcam or phone camera.
                </p>
              </div>

              <div className="border-t border-[#D4DDD1] pt-6">
                <div className="flex items-center gap-3">
                  <Camera className="h-5 w-5 text-[#166534]" aria-hidden="true" />
                  <span className="font-mono text-xs font-medium text-[#526058]">Step 02</span>
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#1F2937]">
                  AI analyzes produce freshness
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5A50]">
                  Our backend validates the image, predicts the produce type and freshness class, and maps the visual regions driving the result.
                </p>
              </div>

              <div className="border-t border-[#D4DDD1] pt-6">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[#166534]" aria-hidden="true" />
                  <span className="font-mono text-xs font-medium text-[#526058]">Step 03</span>
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#1F2937]">
                  Review results & export reports
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5A50]">
                  Inspect side-by-side Grad-CAM heatmaps, track spoilage rates over time, and download PDF or CSV inspection reports.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* About & CTA */}
        <section id="about" className="border-t border-[#E2E8E0] bg-white py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-[#166534] p-8 text-white sm:p-12 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  Ready to reduce spoilage and standardize produce inspection?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-emerald-100">
                  Launch the FreshVision AI workspace to inspect images live, explore pre-loaded sample inspections, or connect directly to the included FastAPI EfficientNet-B0 backend.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleStartInspection}
                  disabled={isBusy}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#A3E635] px-6 py-3 text-sm font-semibold text-[#14532D] transition-colors hover:bg-[#bef264]"
                >
                  <span>Start Inspection</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <Link
                  to="/auth"
                  className="inline-flex items-center whitespace-nowrap rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Create Account
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E2E8E0] bg-[#F8FAF7] py-10">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <BrandMark />
            <p className="mt-2 text-xs text-[#526058]">
              Intelligent Food Freshness Detection · React, Tailwind CSS, FastAPI & Vision AI
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#4B5A50]">
            <a href="#home" className="hover:text-[#166534]">Home</a>
            <a href="#features" className="hover:text-[#166534]">Features</a>
            <a href="#how-it-works" className="hover:text-[#166534]">How It Works</a>
            <Link to="/auth" className="hover:text-[#166534]">Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
