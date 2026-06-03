#!/bin/bash
# ============================================
# 🚀 Deploy Script - Ujian App ke Vercel
# ============================================
# 
# Cara pakai:
#   chmod +x deploy.sh
#   ./deploy.sh
#
# Anda akan diminta memasukkan:
# 1. GitHub Personal Access Token (untuk push kode)
# 2. Atau ikuti panduan manual di bawah
#

set -e

GITHUB_REPO="https://github.com/nomen92/ujian-app.git"
TURSO_URL="libsql://ujian-db-nomen92.aws-ap-northeast-1.turso.io"

echo "========================================"
echo "🚀 Ujian App - Deploy ke Vercel"
echo "========================================"
echo ""

# Step 1: Push ke GitHub
echo "📋 LANGKAH 1: Push kode ke GitHub"
echo "----------------------------------------"
echo ""
echo "Untuk push ke GitHub, Anda perlu Personal Access Token (PAT)."
echo "Cara membuat PAT:"
echo "  1. Buka https://github.com/settings/tokens"
echo "  2. Klik 'Generate new token (classic)'"
echo "  3. Beri nama: 'ujian-app-deploy'"
echo "  4. Centang: repo (full control)"
echo "  5. Klik 'Generate token'"
echo "  6. Copy token yang muncul"
echo ""

read -p "Masukkan GitHub PAT (atau tekan Enter untuk skip): " GITHUB_TOKEN

if [ -n "$GITHUB_TOKEN" ]; then
    echo "Pushing ke GitHub..."
    git remote set-url origin "https://nomen92:${GITHUB_TOKEN}@github.com/nomen92/ujian-app.git"
    git push -u origin main --force
    echo "✅ Kode berhasil di-push ke GitHub!"
    echo ""
    echo "📋 LANGKAH 2: Deploy ke Vercel"
    echo "----------------------------------------"
    echo "1. Buka https://vercel.com"
    echo "2. Sign up / Login dengan GitHub"
    echo "3. Klik 'Add New...' → 'Project'"
    echo "4. Pilih repository 'nomen92/ujian-app'"
    echo "5. Di Environment Variables, tambahkan:"
    echo ""
    echo "   DATABASE_URL = $TURSO_URL"
    echo "   TURSO_AUTH_TOKEN = (token Turso Anda)"
    echo ""
    echo "6. Klik 'Deploy'"
    echo "7. Tunggu ±2 menit sampai selesai"
    echo ""
else
    echo ""
    echo "⏭️  Skip push ke GitHub."
    echo ""
    echo "========================================"
    echo "📋 PANDUAN MANUAL DEPLOY KE VERCEL"
    echo "========================================"
    echo ""
    echo "=== CARA 1: Deploy via GitHub (Rekomendasi) ==="
    echo ""
    echo "Step 1: Buat GitHub PAT"
    echo "  1. Buka https://github.com/settings/tokens"
    echo "  2. Klik 'Generate new token (classic)'"
    echo "  3. Centang: repo"
    echo "  4. Generate & copy token"
    echo ""
    echo "Step 2: Push kode dari komputer Anda"
    echo "  git clone https://github.com/nomen92/ujian-app.git"
    echo "  cd ujian-app"
    echo "  # Copy semua file proyek ke folder ini"
    echo "  git add ."
    echo "  git commit -m 'Deploy exam app'"
    echo "  git push origin main"
    echo ""
    echo "Step 3: Deploy di Vercel"
    echo "  1. Buka https://vercel.com → Login dengan GitHub"
    echo "  2. Add New Project → Pilih 'nomen92/ujian-app'"
    echo "  3. Environment Variables:"
    echo "     DATABASE_URL = $TURSO_URL"
    echo "     TURSO_AUTH_TOKEN = (token Turso Anda)"
    echo "  4. Deploy"
    echo ""
    echo "=== CARA 2: Deploy via Vercel CLI ==="
    echo ""
    echo "  npm i -g vercel"
    echo "  vercel login"
    echo "  vercel --prod"
    echo "  # Set env vars di Vercel dashboard"
    echo ""
fi

echo "========================================"
echo "✅ Setup Turso Database: SUDAH SELESAI"
echo "========================================"
echo "- 80 soal sudah di-import"
echo "- 14 siswa sudah terdaftar"
echo "- Exam config sudah dikonfigurasi"
echo ""
echo "Environment Variables untuk Vercel:"
echo "  DATABASE_URL=$TURSO_URL"
echo "  TURSO_AUTH_TOKEN=(masukkan token Turso Anda)"
