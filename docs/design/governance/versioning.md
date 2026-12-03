# Versioning

Owns how design, architecture, and release versions are labelled and changed. How documents are
written and maintained is described in [document governance](document-governance.md).

## Version and status

- **Design version:** `D0.1.0`.
- **Status:** Approved for the `D` and `A` labels and the change policy, adopted from
  DeliveriesSimulator in
  [FND-20](../decisions/project-foundation.md#fnd-20--docs-and-backlog-system). The app release
  label is **Approved (FND-44)**.

## Version types are independent

The design graph uses semantic-version-style labels, but each label names its
own subject. It is invalid to infer that a change to one label changes another
subject.

| Prefix | Subject | Example | Status |
|---|---|---|---|
| `D` | Design-document set and its decision and detail content | `D0.1.0` | Approved; starts at `D0.1.0` in I01 |
| `A` | Software architecture baseline | `A0.1.0` | Approved; starts at `A0.1.0` in I01 |
| `R` | App release: the version a build shows in the app stores and on the web | `R1.0.0` | Approved (FND-44) |

Add a row for any other subject the project versions independently, such as the
backend API contract designed in I04
([FND-22](../decisions/project-foundation.md#fnd-22--backend-contract-timing-and-the-mock-in-foundations))
or the schema of the fake backend's saved state.

Versions are written with a type prefix even if context might otherwise
disambiguate. `1.0.0` denotes the initial documented baseline only when
qualified as, for example, `A1.0.0`.

## Starting labels

The design and architecture labels start at `D0.1.0` and `A0.1.0` with the first
design-doc set in I01. When they reach `1.0.0` is not decided.

## App release label

**Approved (FND-44).** The `R` label versions the app
that customers install or open:

- `R0.x.y` for builds before the first store release; `R1.0.0` is the first store
  release, prepared in I05.
- In the stores the label is written without its prefix: Android's
  `versionName` and iOS's `CFBundleShortVersionString` are `1.0.0` for `R1.0.0`.
- Every store build also has a build number that only grows (Android's
  `versionCode`, iOS's `CFBundleVersion`). It is not part of the label.
- The `R` label does not imply a `D` or `A` change, or the reverse.

Capacitor and the Android and iOS projects are added in I05
([FND-33](../decisions/project-foundation.md#fnd-33--native-work-moves-to-the-release-initiative)),
so the store fields apply from then.

## Change policy

Use SemVer semantics for each labelled dimension:

- **Major:** incompatible change to that dimension's documented contract or governing structure.
- **Minor:** backward-compatible capability or design addition.
- **Patch:** correction or clarification that does not alter the contract.
