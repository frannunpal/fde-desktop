#!/bin/bash

# Script para revisar PRs de dependabot localmente
# Uso: ./scripts/check-dependabot-prs.sh [--auto-merge]

AUTO_MERGE=false
if [[ "$1" == "--auto-merge" ]]; then
  AUTO_MERGE=true
fi

# Función para volver a main de forma segura
go_to_main() {
  git checkout main 2>/dev/null && return 0
  git checkout origin/main 2>/dev/null && return 0
  git checkout -b main origin/main 2>/dev/null && return 0
  echo "⚠️  No se pudo volver a main"
  return 1
}

# Función para obtener PRs abiertas
fetch_open_prs() {
  gh pr list --author "app/dependabot" --state open --json number,title,headRefName --jq '.[] | @base64' 2>/dev/null
}

echo "🔍 Buscando PRs de dependabot..."

# Asegurar que empezamos en main
go_to_main

# Fetch para tener referencias actualizadas
git fetch --all --prune 2>/dev/null

while true; do
  # Obtener PRs de dependabot
  mapfile -t PRS < <(fetch_open_prs)

  if [[ ${#PRS[@]} -eq 0 ]]; then
    echo "✅ No hay más PRs de dependabot abiertas"
    break
  fi

  echo "📋 Encontradas ${#PRS[@]} PR(s) pendientes"

  # Procesar solo la primera PR de la lista
  PR_ENCODED="${PRS[0]}"
  PR=$(echo "$PR_ENCODED" | base64 -d)
  PR_NUMBER=$(echo "$PR" | jq -r '.number')
  PR_TITLE=$(echo "$PR" | jq -r '.title')
  PR_BRANCH=$(echo "$PR" | jq -r '.headRefName')

  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "📦 PR #$PR_NUMBER: $PR_TITLE"
  echo "   Branch: $PR_BRANCH"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  # Fetch y checkout de la PR
  echo "⬇️  Descargando PR..."
  if ! gh pr checkout "$PR_NUMBER" 2>/dev/null; then
    echo "⚠️  No se pudo descargar PR #$PR_NUMBER (¿ya mergeada?)"
    go_to_main
    continue
  fi

  # Instalar dependencias
  echo "📦 Instalando dependencias..."
  if ! bun install --frozen-lockfile 2>/dev/null; then
    if ! bun install 2>/dev/null; then
      echo "⚠️  Error instalando dependencias para PR #$PR_NUMBER"
      go_to_main
      continue
    fi
  fi

  # Correr tests
  echo "🧪 Ejecutando tests..."
  if bun run test:run 2>&1; then
    echo ""
    echo "✅ Tests PASADOS para PR #$PR_NUMBER"
    
    # Volver a main antes de mergear
    go_to_main
    
    if $AUTO_MERGE; then
      echo "🔀 Auto-merge habilitado, mergeando..."
      gh pr merge "$PR_NUMBER" --squash --delete-branch
      echo "✅ PR #$PR_NUMBER mergeada"
      # Actualizar referencias
      git fetch --prune 2>/dev/null
    else
      echo "¿Merge esta PR? (y/n)"
      read -r response </dev/tty
      if [[ "$response" == "y" || "$response" == "Y" ]]; then
        gh pr merge "$PR_NUMBER" --squash --delete-branch
        echo "✅ PR #$PR_NUMBER mergeada"
        git fetch --prune 2>/dev/null
      else
        echo "⏭️  Saltando PR #$PR_NUMBER"
      fi
    fi
  else
    echo ""
    echo "❌ Tests FALLARON para PR #$PR_NUMBER"
    
    # Volver a main
    go_to_main
    
    if ! $AUTO_MERGE; then
      echo "¿Cerrar esta PR? (y/n)"
      read -r response </dev/tty
      if [[ "$response" == "y" || "$response" == "Y" ]]; then
        gh pr close "$PR_NUMBER" --comment "Tests fallaron en revisión local"
        echo "🗑️  PR #$PR_NUMBER cerrada"
      else
        echo "⏭️  Saltando PR #$PR_NUMBER"
      fi
    fi
  fi
done

echo ""
echo "✨ Revisión completada"