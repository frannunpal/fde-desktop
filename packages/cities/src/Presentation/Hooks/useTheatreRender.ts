/**
 * useTheatreRender - Layer Theatre overrides on top of the atmosphere base
 *
 * useDayNightCycle always writes the interpolated atmosphere into store.render.
 * When Theatre is OFF this hook does nothing.
 * When Theatre transitions OFF -> ON it seeds the flat editable controls
 * (turbidity, rayleigh, intensities, bloom, fog density, tone mapping) from the
 * current store.render values so the panel opens with the live scene's values
 * — preventing the visual jump that came from stale schema defaults.
 * While Theatre is ON it writes only those override fields back into
 * store.render. Phase-driven colors and windowEmissive* are left to the base.
 */

import { useEffect, useRef } from 'react';
import { useCitiesStore } from '../../Infrastructure/Stores/citiesStore';

export function useTheatreRender() {
  const showTheatreEditor = useCitiesStore(s => s.showTheatreEditor);
  const updateRender = useCitiesStore(s => s.updateRender);

  // Track when the base publishes a new atmosphere — we re-apply overrides on top.
  const renderTimeOfDay = useCitiesStore(s => s.render.timeOfDay);

  const ambientIntensity = useCitiesStore(s => s.ambientIntensity);
  const directionalIntensity = useCitiesStore(s => s.directionalIntensity);
  const turbidity = useCitiesStore(s => s.turbidity);
  const rayleigh = useCitiesStore(s => s.rayleigh);
  const mieCoefficient = useCitiesStore(s => s.mieCoefficient);
  const mieDirectionalG = useCitiesStore(s => s.mieDirectionalG);
  const bloomIntensity = useCitiesStore(s => s.bloomIntensity);
  const bloomThreshold = useCitiesStore(s => s.bloomThreshold);
  const bloomRadius = useCitiesStore(s => s.bloomRadius);
  const vignetteIntensity = useCitiesStore(s => s.vignetteIntensity);
  const toneMappingExposure = useCitiesStore(s => s.toneMappingExposure);
  const toneMappingWhitePoint = useCitiesStore(s => s.toneMappingWhitePoint);
  const fogDensity = useCitiesStore(s => s.fogDensity);
  const fogNear = useCitiesStore(s => s.fogNear);
  const fogFar = useCitiesStore(s => s.fogFar);
  const cameraFov = useCitiesStore(s => s.cameraFov);
  const cameraNear = useCitiesStore(s => s.cameraNear);
  const cameraFar = useCitiesStore(s => s.cameraFar);
  const orbitMinDistance = useCitiesStore(s => s.orbitMinDistance);
  const orbitMaxDistance = useCitiesStore(s => s.orbitMaxDistance);

  // Orbit params
  const orbitDampingFactor = useCitiesStore(s => s.orbitDampingFactor);
  const orbitMaxPolarAngle = useCitiesStore(s => s.orbitMaxPolarAngle);
  const orbitMinPolarAngle = useCitiesStore(s => s.orbitMinPolarAngle);

  // Lighting
  const baseAmbientIntensity = useCitiesStore(s => s.baseAmbientIntensity);

  // Shadows
  const enableShadows = useCitiesStore(s => s.enableShadows);
  const shadowMapSize = useCitiesStore(s => s.shadowMapSize);
  const shadowBias = useCitiesStore(s => s.shadowBias);
  const shadowCameraSize = useCitiesStore(s => s.shadowCameraSize);
  const shadowCameraFar = useCitiesStore(s => s.shadowCameraFar);

  // Sky
  const skyDistance = useCitiesStore(s => s.skyDistance);

  // Stars
  const starsRadius = useCitiesStore(s => s.starsRadius);
  const starsDepth = useCitiesStore(s => s.starsDepth);
  const starsCount = useCitiesStore(s => s.starsCount);
  const starsFactor = useCitiesStore(s => s.starsFactor);
  const starsSaturation = useCitiesStore(s => s.starsSaturation);
  const starsSpeed = useCitiesStore(s => s.starsSpeed);
  const starsFade = useCitiesStore(s => s.starsFade);

  // Fog
  const fogColor = useCitiesStore(s => s.fogColor);

  // Post-processing
  const bloomLuminanceSmoothing = useCitiesStore(s => s.bloomLuminanceSmoothing);
  const bloomMipmapBlur = useCitiesStore(s => s.bloomMipmapBlur);
  const vignetteOffset = useCitiesStore(s => s.vignetteOffset);
  const toneMappingMode = useCitiesStore(s => s.toneMappingMode);
  const smaaEnabled = useCitiesStore(s => s.smaaEnabled);
  const smaaPreset = useCitiesStore(s => s.smaaPreset);

  // Seed flat controls from current store.render when Theatre activates.
  // Done once per OFF -> ON transition so subsequent edits are preserved.
  const wasActiveRef = useRef(false);
  useEffect(() => {
    if (showTheatreEditor && !wasActiveRef.current) {
      const s = useCitiesStore.getState();
      const r = s.render;
      s.setTurbidity(r.turbidity);
      s.setRayleigh(r.rayleigh);
      s.setMieCoefficient(r.mieCoefficient);
      s.setMieDirectionalG(r.mieDirectionalG);
      s.setDirectionalIntensity(r.sunIntensity);
      s.setAmbientIntensity(r.hemisphereIntensity);
      s.setBloomIntensity(r.bloomIntensity);
      s.setBloomThreshold(r.bloomThreshold);
      s.setBloomRadius(r.bloomRadius);
      s.setVignetteIntensity(r.vignetteIntensity);
      s.setToneMappingExposure(r.toneMappingExposure);
      s.setToneMappingWhitePoint(r.toneMappingWhitePoint);
      s.setFogDensity(r.fogDensity);
      s.setFogNear(r.fogNear);
      s.setFogFar(r.fogFar);

      // New seed values — pull from store's flat fields
      s.setOrbitDampingFactor(s.orbitDampingFactor);
      s.setOrbitMaxPolarAngle(s.orbitMaxPolarAngle);
      s.setOrbitMinPolarAngle(s.orbitMinPolarAngle);
      s.setBaseAmbientIntensity(s.baseAmbientIntensity);
      s.setShadowMapSize(s.shadowMapSize);
      s.setShadowBias(s.shadowBias);
      s.setShadowCameraSize(s.shadowCameraSize);
      s.setShadowCameraFar(s.shadowCameraFar);
      s.setEnableShadows(s.enableShadows);
      s.setSkyDistance(s.skyDistance);
      s.setStarsRadius(s.starsRadius);
      s.setStarsDepth(s.starsDepth);
      s.setStarsCount(s.starsCount);
      s.setStarsFactor(s.starsFactor);
      s.setStarsSaturation(s.starsSaturation);
      s.setStarsSpeed(s.starsSpeed);
      s.setStarsFade(s.starsFade);
      s.setFogColor(s.fogColor);
      s.setBloomLuminanceSmoothing(s.bloomLuminanceSmoothing);
      s.setBloomMipmapBlur(s.bloomMipmapBlur);
      s.setVignetteOffset(s.vignetteOffset);
      s.setToneMappingMode(s.toneMappingMode);
      s.setSmaaEnabled(s.smaaEnabled);
      s.setSmaaPreset(s.smaaPreset);
    }
    wasActiveRef.current = showTheatreEditor;
  }, [showTheatreEditor]);

  // While Theatre is ON, override the physical/numeric fields of store.render.
  // Colors, sunPosition, phase and windowEmissive* keep flowing from the base.
  useEffect(() => {
    if (!showTheatreEditor) return;

    updateRender({
      turbidity,
      rayleigh,
      mieCoefficient,
      mieDirectionalG,
      sunIntensity: directionalIntensity,
      hemisphereIntensity: ambientIntensity,
      bloomIntensity,
      bloomThreshold,
      bloomRadius,
      vignetteIntensity,
      toneMappingExposure,
      toneMappingWhitePoint,
      fogDensity,
      fogNear,
      fogFar,
      cameraFov,
      cameraNear,
      cameraFar,
      orbitMinDistance,
      orbitMaxDistance,
    });

    // Also sync flat store fields that are NOT in render state but need
    // to be updated so the UI reflects Theatre edits immediately.
    const s = useCitiesStore.getState();
    s.setOrbitDampingFactor(orbitDampingFactor);
    s.setOrbitMaxPolarAngle(orbitMaxPolarAngle);
    s.setOrbitMinPolarAngle(orbitMinPolarAngle);
    s.setBaseAmbientIntensity(baseAmbientIntensity);
    s.setEnableShadows(enableShadows);
    s.setShadowMapSize(shadowMapSize);
    s.setShadowBias(shadowBias);
    s.setShadowCameraSize(shadowCameraSize);
    s.setShadowCameraFar(shadowCameraFar);
    s.setSkyDistance(skyDistance);
    s.setStarsRadius(starsRadius);
    s.setStarsDepth(starsDepth);
    s.setStarsCount(starsCount);
    s.setStarsFactor(starsFactor);
    s.setStarsSaturation(starsSaturation);
    s.setStarsSpeed(starsSpeed);
    s.setStarsFade(starsFade);
    s.setFogColor(fogColor);
    s.setBloomLuminanceSmoothing(bloomLuminanceSmoothing);
    s.setBloomMipmapBlur(bloomMipmapBlur);
    s.setVignetteOffset(vignetteOffset);
    s.setToneMappingMode(toneMappingMode);
    s.setSmaaEnabled(smaaEnabled);
    s.setSmaaPreset(smaaPreset);
  }, [
    showTheatreEditor,
    renderTimeOfDay,
    ambientIntensity,
    directionalIntensity,
    turbidity,
    rayleigh,
    mieCoefficient,
    mieDirectionalG,
    bloomIntensity,
    bloomThreshold,
    bloomRadius,
    vignetteIntensity,
    toneMappingExposure,
    toneMappingWhitePoint,
    fogDensity,
    fogNear,
    fogFar,
    cameraFov,
    cameraNear,
    cameraFar,
    orbitMinDistance,
    orbitMaxDistance,
    // New deps
    orbitDampingFactor,
    orbitMaxPolarAngle,
    orbitMinPolarAngle,
    baseAmbientIntensity,
    enableShadows,
    shadowMapSize,
    shadowBias,
    shadowCameraSize,
    shadowCameraFar,
    skyDistance,
    starsRadius,
    starsDepth,
    starsCount,
    starsFactor,
    starsSaturation,
    starsSpeed,
    starsFade,
    fogColor,
    bloomLuminanceSmoothing,
    bloomMipmapBlur,
    vignetteOffset,
    toneMappingMode,
    smaaEnabled,
    smaaPreset,
    updateRender,
  ]);
}
