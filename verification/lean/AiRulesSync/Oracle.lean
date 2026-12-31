import Lean.Data.Json
import AiRulesSync.ConfigMerge
import AiRulesSync.DotfileAny

open Lean (Json ToJson FromJson)
open AiRulesSync

private def assocToLayer (pairs : List (String × String)) : LayerConfig String String :=
  fun k => (pairs.find? (fun p => p.1 == k)).map Prod.snd

private def parsePairs (j : Json) : Except String (List (String × String)) := do
  let arr ← j.getArr?
  arr.toList.mapM fun item => do
    let pair ← item.getArr?
    if h : pair.size = 2 then
      let k ← pair[0].getStr?
      let v ← pair[1].getStr?
      return (k, v)
    else
      throw "expected [key, value] pair"

private def parseOptStr (j : Json) (field : String) : Except String (Option String) :=
  match j.getObjVal? field with
  | .error _ => return none
  | .ok Json.null => return none
  | .ok v => return some (← v.getStr?)

private def parseStrList (j : Json) (field : String) : Except String (List String) := do
  let arr ← (← j.getObjVal? field).getArr?
  arr.toList.mapM Json.getStr?

private def handleRequest (req : Json) : Except String Json := do
  let op ← (← req.getObjVal? "op").getStr?
  match op with
  | "mergeThreeLayer" =>
      let u ← parsePairs (← req.getObjVal? "user")
      let p ← parsePairs (← req.getObjVal? "project")
      let l ← parsePairs (← req.getObjVal? "local")
      let keys ← parseStrList req "keys"
      let merged := mergeThreeLayer (assocToLayer u) (assocToLayer p) (assocToLayer l)
      let results := keys.map fun k =>
        let vJson := match merged k with
          | some v => Json.str v
          | none => Json.null
        Json.arr #[Json.str k, vJson]
      return Json.arr results.toArray
  | "resolveSourceDir" =>
      let ov ← parseOptStr req "override"
      let ex ← parseOptStr req "explicit"
      let wc ← parseOptStr req "wildcard"
      let df ← (← req.getObjVal? "default").getStr?
      return Json.str (resolveSourceDir ov ex wc df)
  | "validateTargetPath" =>
      let root ← parseStrList req "root"
      let target ← parseStrList req "target"
      let hasNull ← (← req.getObjVal? "hasNull").getBool?
      let isAbs ← (← req.getObjVal? "isAbs").getBool?
      let parentReal ← parseStrList req "parentReal"
      return Json.bool (validateTargetPath root target parentReal hasNull isAbs).isSome
  | "classifyHardlink" =>
      let tDev ← (← req.getObjVal? "targetDev").getNat?
      let tIno ← (← req.getObjVal? "targetIno").getNat?
      let sDev ← (← req.getObjVal? "srcDev").getNat?
      let sIno ← (← req.getObjVal? "srcIno").getNat?
      let cls := classifyHardlink (tDev, tIno) (sDev, sIno)
      let s := match cls with
        | .liveHardlink => "liveHardlink"
        | .unmanaged => "unmanaged"
      return Json.str s
  | other =>
      throw s!"Unknown oracle op: {other}"

def main : IO Unit := do
  let stdin ← IO.getStdin
  let input ← stdin.getLine
  match Json.parse input with
  | .error err =>
      IO.eprintln s!"JSON parse error: {err}"
      IO.Process.exit 1
  | .ok j =>
      match j.getArr? with
      | .error err =>
          IO.eprintln s!"Expected JSON array of requests: {err}"
          IO.Process.exit 1
      | .ok reqs =>
          match reqs.toList.mapM handleRequest with
          | .error err =>
              IO.eprintln s!"Oracle error: {err}"
              IO.Process.exit 1
          | .ok res =>
              IO.println (Json.arr res.toArray).compress
