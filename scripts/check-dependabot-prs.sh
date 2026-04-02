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

MERGED_COUNT=0
CLOSED_COUNT=0
MERGED_PRS=()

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
  if bun run test:unit 2>&1; then
    echo ""
    echo "✅ Tests PASADOS para PR #$PR_NUMBER"
    
    # Volver a main antes de mergear
    go_to_main
    
    if $AUTO_MERGE; then
      echo "🔀 Auto-merge habilitado..."
      # Merge local (squash)
      git merge --squash "origin/$PR_BRANCH" 2>/dev/null
      if [[ $? -eq 0 ]]; then
        git commit -m "chore: merge PR #$PR_NUMBER - $PR_TITLE" --no-verify
        if [[ $? -eq 0 ]]; then
          ((MERGED_COUNT++))
          MERGED_PRS+=("#$PR_NUMBER")
          echo "✅ PR #$PR_NUMBER mergeada localmente"
          # Cerrar la PR en GitHub
          gh pr close "$PR_NUMBER" --comment "Tests passed. Merged locally." 2>/dev/null
        fi
      else
        echo "⚠️  Conflicto en PR #$PR_NUMBER, saltando..."
        git merge --abort 2>/dev/null
      fi
    else
      echo "¿Merge esta PR? (y/n)"
      read -r response </dev/tty
      if [[ "$response" == "y" || "$response" == "Y" ]]; then
        # Merge local (squash)
        git merge --squash "origin/$PR_BRANCH" 2>/dev/null
        if [[ $? -eq 0 ]]; then
          git commit -m "chore: merge PR #$PR_NUMBER - $PR_TITLE" --no-verify
          if [[ $? -eq 0 ]]; then
            ((MERGED_COUNT++))
            MERGED_PRS+=("#$PR_NUMBER")
            echo "✅ PR #$PR_NUMBER mergeada localmente"
            # Cerrar la PR en GitHub
            gh pr close "$PR_NUMBER" --comment "Tests passed. Merged locally." 2>/dev/null
          fi
        else
          echo "⚠️  Conflicto en PR #$PR_NUMBER, saltando..."
          git merge --abort 2>/dev/null
        fi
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
        ((CLOSED_COUNT++))
        echo "🗑️  PR #$PR_NUMBER cerrada"
      else
        echo "⏭️  Saltando PR #$PR_NUMBER"
      fi
    fi
  fi
done

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 Resumen:"
echo "   ✅ Mergeadas localmente: $MERGED_COUNT (${MERGED_PRS[*]})"
echo "   🗑️  Cerradas: $CLOSED_COUNT"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Hacer un único push al final si hubo merges
if [[ $MERGED_COUNT -gt 0 ]]; then
  echo ""
  echo "📦 Instalando dependencias finales..."
  bun install 2>/dev/null
  
  echo "🧪 Ejecutando tests finales..."
  if bun run test:unit 2>&1; then
    echo ""
    echo "📤 ¿Push a origin/main? (y/n)"
    read -r response </dev/tty
    if [[ "$response" == "y" || "$response" == "Y" ]]; then
      git push origin main
      echo "✅ Cambios subidos a origin/main"
    else
      echo "⏸️  Cambios listos para push manual"
    fi
  else
    echo ""
    echo "❌ Tests finales fallaron. Revisa los cambios antes de push."
    echo "   Los merges están en local, puedes revertir con: git reset --hard origin/main"
  fi
fi

echo ""
echo "✨ Revisión completada"