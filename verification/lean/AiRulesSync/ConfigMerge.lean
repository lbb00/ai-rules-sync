/-!
# ConfigMerge: Formal verification of 3-layer config merge & 4-tier sourceDir resolution
Models `mergeCombined`, `mergeLayeredConfigs`, and `resolveSourceDir` in `src/project-config.ts`.
-/

namespace AiRulesSync

/-- Abstract single-layer key-value map (e.g. a tool.subtype dependency section). -/
abbrev LayerConfig (K V : Type) := K → Option V

/-- Empty configuration layer. -/
def emptyLayer {K V : Type} : LayerConfig K V := fun _ => none

/-- Right-biased merge matching `mergeCombined(base, override)`:
    entries in `override` win when present; otherwise fall back to `base`. -/
def mergeLayer {K V : Type} (base override : LayerConfig K V) : LayerConfig K V :=
  fun k =>
    match override k with
    | some v => some v
    | none   => base k

/-- 3-layer configuration merge matching `mergeLayeredConfigs(user, project, local)`:
    precedence order is `local (private) > project (shared) > user (global)`. -/
def mergeThreeLayer {K V : Type} (user project local_ : LayerConfig K V) : LayerConfig K V :=
  mergeLayer (mergeLayer user project) local_

theorem mergeLayer_override_wins {K V : Type} (base override : LayerConfig K V) (k : K) (v : V)
    (h : override k = some v) :
    mergeLayer base override k = some v := by
  simp [mergeLayer, h]

theorem mergeLayer_fallback_base {K V : Type} (base override : LayerConfig K V) (k : K)
    (h : override k = none) :
    mergeLayer base override k = base k := by
  simp [mergeLayer, h]

theorem mergeThreeLayer_local_precedence {K V : Type}
    (user project local_ : LayerConfig K V) (k : K) (v : V)
    (hLocal : local_ k = some v) :
    mergeThreeLayer user project local_ k = some v := by
  simp [mergeThreeLayer, mergeLayer, hLocal]

theorem mergeThreeLayer_project_precedence {K V : Type}
    (user project local_ : LayerConfig K V) (k : K) (v : V)
    (hLocal : local_ k = none) (hProj : project k = some v) :
    mergeThreeLayer user project local_ k = some v := by
  simp [mergeThreeLayer, mergeLayer, hLocal, hProj]

theorem mergeThreeLayer_user_fallback {K V : Type}
    (user project local_ : LayerConfig K V) (k : K)
    (hLocal : local_ k = none) (hProj : project k = none) :
    mergeThreeLayer user project local_ k = user k := by
  simp [mergeThreeLayer, mergeLayer, hLocal, hProj]

theorem mergeLayer_assoc {K V : Type} (a b c : LayerConfig K V) :
    mergeLayer (mergeLayer a b) c = mergeLayer a (mergeLayer b c) := by
  funext k
  cases hc : c k <;> cases hb : b k <;> simp [mergeLayer, hc, hb]

theorem mergeLayer_idem {K V : Type} (a : LayerConfig K V) :
    mergeLayer a a = a := by
  funext k
  cases ha : a k <;> simp [mergeLayer, ha]

theorem mergeLayer_empty_left {K V : Type} (a : LayerConfig K V) :
    mergeLayer emptyLayer a = a := by
  funext k
  cases ha : a k <;> simp [mergeLayer, emptyLayer, ha]

theorem mergeLayer_empty_right {K V : Type} (a : LayerConfig K V) :
    mergeLayer a emptyLayer = a := by
  funext k
  simp [mergeLayer, emptyLayer]

/-- 4-tier sourceDir resolution matching `resolveSourceDir`:
    `override (CLI/global) > explicit (repo tool) > wildcard ("*") > default (adapter)`. -/
def resolveSourceDir {D : Type}
    (overrideDir explicitDir wildcardDir : Option D) (defaultDir : D) : D :=
  match overrideDir with
  | some d => d
  | none =>
    match explicitDir with
    | some d => d
    | none =>
      match wildcardDir with
      | some d => d
      | none => defaultDir

theorem resolveSourceDir_override_wins {D : Type} (d : D) (e w : Option D) (defD : D) :
    resolveSourceDir (some d) e w defD = d := rfl

theorem resolveSourceDir_explicit_wins {D : Type} (d : D) (w : Option D) (defD : D) :
    resolveSourceDir none (some d) w defD = d := rfl

theorem resolveSourceDir_wildcard_wins {D : Type} (d : D) (defD : D) :
    resolveSourceDir none none (some d) defD = d := rfl

theorem resolveSourceDir_default_fallback {D : Type} (defD : D) :
    resolveSourceDir none none none defD = defD := rfl

end AiRulesSync
