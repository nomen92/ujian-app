#!/bin/bash
# ============================================
# 🚀 PUSH KE GITHUB - Ujian App
# ============================================
#
# SEBELUM MENJALANKAN SCRIPT INI:
# 1. Buka https://github.com/settings/tokens
# 2. Klik "Generate new token (classic)"
# 3. Beri nama: ujian-app-deploy
# 4. Centang: repo (full control of private repositories)
# 5. Klik "Generate token"
# 6. Copy token yang muncul
#
# CARA JALANKAN:
#   bash push-to-github.sh
#
# ============================================

set -e

echo "========================================"
echo "🚀 Push Ujian App ke GitHub"
echo "========================================"
echo ""

# Ask for GitHub token
echo "Masukkan GitHub Personal Access Token Anda:"
echo "(Dari: https://github.com/settings/tokens)"
read -s GITHUB_TOKEN

if [ -z "$GITHUB_TOKEN" ]; then
  echo "❌ Token tidak boleh kosong!"
  exit 1
fi

echo ""
echo "Pushing ke GitHub..."

# Set remote URL with token
cd /home/z/my-project
git remote set-url origin "https://nomen92:${GITHUB_TOKEN}@github.com/nomen92/ujian-app.git"

# Push to GitHub
git push -u origin main --force 2>&1

# Remove token from remote URL for security
git remote set-url origin "https://github.com/nomen92/ujian-app.git"

echo ""
echo "✅ Kode berhasil di-push ke GitHub!"
echo ""
echo "Repository: https://github.com/nomen92/ujian-app"
echo ""
echo "========================================"
echo "📋 LANGKAH SELANJUTNYA: Deploy ke Vercel"
echo "========================================"
echo ""
echo "1. Buka https://vercel.com"
echo "2. Sign up / Login dengan GitHub"
echo "3. Klik 'Add New...' → 'Project'"
echo "4. Pilih repository 'nomen92/ujian-app'"
echo "5. Di Environment Variables, tambahkan:"
echo ""
echo "   Key: DATABASE_URL"
echo "   Value: libsql://ujian-db-nomen92.aws-ap-northeast-1.turso.io"
echo ""
echo "   Key: TURSO_AUTH_TOKEN"
echo "   Value: (paste token Turso Anda)"
echo ""
echo "6. Klik 'Deploy'"
echo "7. Tunggu ±2 menit"
echo ""
echo "🎉 Selesai! URL ujian Anda akan tersedia di Vercel."
