# Activity Management Module - Enhanced Migration Roadmap

**Version**: 2.0 (FROZEN - Implementation Baseline)  
**Date**: January 6, 2027  
**Source of Truth**: Finalized API Contract (API_contract.md)  
**Status**: ✅ APPROVED - READY FOR IMPLEMENTATION  
**Approach**: Modular, Staged, Contract-Driven with Dependency Analysis

---

## Executive Summary

This enhanced roadmap breaks the Activity Management migration into **9 independent modules** with comprehensive dependency analysis, staged implementation, and strict completion gates.

**Total Modules**: 9  
**Source of Truth**: API Contract only (no backend testing required)  
**Implementation Strategy**: One module at a time, staged execution, git checkpoints

---

## Migration Principles

1. ✅ **API Contract is the only source of truth** - Frontend implements contract exactly
2. ✅ **No backend verification required** - Contract defines expected behavior
3. ✅ **Modular implementation** - Each module is independently completable
4. ✅ **Staged execution** - 6 stages per module (Analysis → Types → Services → Hooks → UI → Cleanup)
5. ✅ **Dependency analysis** - Every obsolete item analyzed for safe removal
6. ✅ **Git checkpoints** - Before and after every module
7. ✅ **Completion gates** - Strict criteria before moving forward

---

## Engineering Rules

### Rule 1: Symbol-Based Code Location

**Never rely on line numbers when locating code.**

Always locate functions, hooks, types, components, and methods by **symbol name** rather than file line numbers.

**Why**: Line numbers change as code is modified. Symbol names are stable identifiers.

**Example**:
```
❌ WRONG: "Remove line 96-99 from activity-management-service.ts"
✅ RIGHT: "Remove deleteActivity() method from activity-management-service.ts"
```

**Implementation**:
- Use grep/search to find symbols by name
- Use IDE "Go to Definition" or "Find All References"
- Reference symbols in commit messages and documentation
- Use code analysis tools to locate symbols programmatically

---

### Rule 2: Verify Contract Compliance Before Modification

**Before modifying any file:**

1. **Compare it against the API Contract**
   - Read the relevant contract section
   - Identify what the contract requires
   - Check if current implementation matches

2. **If it already complies with the contract, do NOT modify it**
   - No changes needed = no risk introduced
   - Document that verification was done
   - Move to next file

3. **Only modify if contract requires changes**
   - Document what changed and why
   - Reference specific contract sections
   - Ensure modification brings code into compliance

**Example Verification Process**:
```
File: activity-management-service.ts
Method: createActivity()

Step 1: Check API Contract
  - Contract: POST /activities with CreateActivityRequest payload
  
Step 2: Check Current Implementation
  - Current: POST /activities with CreateActivityRequest payload
  
Step 3: Decision
  - Status: ✅ Already compliant
  - Action: No modification needed
  - Documentation: "createActivity() verified compliant with contract"
```

---

### Rule 3: Strict Removal Safety Protocol

**Before removing any code:**

Follow this mandatory 4-step verification process:

#### Step 1: Verify Not Required by API Contract
- Check API Contract thoroughly
- Confirm endpoint/method is NOT defined
- Document contract section reviewed
- If in contract → DO NOT REMOVE

#### Step 2: Verify No Frontend Dependencies
- Check all service layer dependencies
- Check all hook layer dependencies
- Check all component dependencies
- Check all type dependencies
- If dependencies exist → Document for refactoring first

#### Step 3: Run Project-Wide Reference Search
```bash
# Search for method name
grep -r "methodName" src/

# Search for hook name
grep -r "useHookName" src/

# Search for type name
grep -r "TypeName" src/

# Search for component name
grep -r "ComponentName" src/
```
- Document all references found
- Verify each reference is also obsolete
- Plan removal order (dependents first, then dependency)

#### Step 4: Remove or Deprecate
- If zero references → Candidate for removal, proceed to Safe Code Removal Protocol
- If references exist but obsolete → Mark dependents for removal first
- If uncertain → Deprecate instead of remove
- Document removal plan

**Deprecation Pattern**:
```typescript
/**
 * @deprecated This method is not in the API Contract and will be removed.
 * Use the contract-compliant alternative instead.
 */
async obsoleteMethod() {
  console.warn('obsoleteMethod is deprecated and will be removed')
  // ... existing implementation
}
```

**Removal Safety Levels**:
- 🟢 **CANDIDATE FOR REMOVAL**: Zero references, not in contract, analysis complete
- 🟡 **REMOVAL PENDING VERIFICATION**: Dependencies identified, verification in progress
- 🟠 **READY FOR REMOVAL**: All gates passed, final deletion approved
- � **DO NOT REMOVE**: In contract or has active dependencies

---

### Rule 4: Migration Completion Report

**After every completed module, generate a comprehensive report.**

#### Report Template

```markdown
# Migration Completion Report - Module [X]: [Module Name]

**Date**: [Date]
**Module**: Module [X] - [Module Name]
**Status**: ✅ COMPLETE
**Git Commit**: [commit hash]

---

## Summary

Brief description of module scope and objectives.

---

## Files Modified

### Services
- `src/services/[file].ts` - [What changed]
- `src/services/[file].test.ts` - [What changed]

### Hooks
- `src/hooks/[file].ts` - [What changed]
- `src/hooks/index.ts` - [What changed]

### Types
- `src/types/[file].ts` - [What changed]

### Components
- `src/components/[file].tsx` - [What changed]

### Pages
- `src/pages/admin/[file].tsx` - [What changed]
- `src/pages/member/[file].tsx` - [What changed]

**Total Files Modified**: [count]

---

## Code Changes

### Types Modified
- `[TypeName]` - [verified/updated/added]
- `[InterfaceName]` - [verified/updated/added]

### Services Modified
- `[methodName]()` - [verified/updated/removed]
- `[methodName]()` - [verified/updated/removed]

### Hooks Modified
- `[useHookName]()` - [verified/updated/removed]
- `[useHookName]()` - [verified/updated/removed]

### Components Modified
- `[ComponentName]` - [What changed in UI]
- `[ComponentName]` - [What changed in UI]

---

## API Changes

### Endpoints Verified
- `[METHOD] [/path]` - ✅ Compliant with contract
- `[METHOD] [/path]` - ✅ Compliant with contract

### Endpoints Modified
- `[METHOD] [/old/path]` → `[METHOD] [/new/path]` - [Reason]

### Endpoints Removed
- `[METHOD] [/path]` - ❌ Not in contract

### Endpoints Added
- `[METHOD] [/path]` - ➕ Required by contract

---

## Removed Code

### Methods Removed
- `[methodName]()` from `[file].ts` - [Reason]

### Hooks Removed
- `[useHookName]()` from `[file].ts` - [Reason]

### Components Removed
- `[ComponentName]` from `[file].tsx` - [Reason]

### Types Removed
- `[TypeName]` from `[file].ts` - [Reason]

---

## Added Code

### Methods Added
- `[methodName]()` in `[file].ts` - [Reason]

### Hooks Added
- `[useHookName]()` in `[file].ts` - [Reason]

### Components Added
- `[ComponentName]` in `[file].tsx` - [Reason]

### Types Added
- `[TypeName]` in `[file].ts` - [Reason]

---

## Acceptance Criteria Status

- [x] Criterion 1
- [x] Criterion 2
- [x] Criterion 3
...

**Status**: ✅ All criteria met

---

## Verification Status

### TypeScript Compilation
```
Command: npm run type-check
Status: ✅ PASS
Errors: 0
Warnings: 0
```

### ESLint
```
Command: npm run lint
Status: ✅ PASS
Errors: 0
Warnings: [count]
```

### Build
```
Command: npm run build
Status: ✅ PASS
Build Time: [time]
Output Size: [size]
```

### Manual Testing
- [x] Tested [workflow 1]
- [x] Tested [workflow 2]
- [x] No console errors
- [x] Network requests correct

---

## Git Commit Information

**Branch**: activity-migration-module-[X]
**Commit Hash**: [full hash]
**Commit Message**: 
```
feat: complete activity migration module [X] - [module name]

- [Change 1]
- [Change 2]
- [Change 3]

All tests passing, build successful
```

---

## Issues Encountered

[If any issues were found and resolved, document them here]

**Issue**: [Description]
**Resolution**: [How it was fixed]
**Impact**: [What changed as a result]

---

## Roadmap Updates

[If any roadmap updates were needed based on findings]

**Update**: [What was updated in roadmap]
**Reason**: [Why the update was necessary]
**Modules Affected**: [Which future modules are impacted]

---

## Next Steps

- [ ] Merge module [X] branch to main
- [ ] Begin module [X+1]: [Next module name]
- [ ] Update overall migration progress tracker

---

**Report Generated**: [Date and Time]
**Generated By**: [Agent/Developer name]
```

#### Report Storage

Save each report as:
```
MIGRATION_REPORT_MODULE_[X]_[MODULE_NAME].md
```

Example: `MIGRATION_REPORT_MODULE_1_ACTIVITY_CRUD.md`

---

## ROADMAP VERSION CONTROL

### Version 2.0 - FROZEN (Implementation Baseline)

**Status**: ✅ **FROZEN - DO NOT MODIFY**

**Freeze Date**: January 6, 2027

**Baseline Commit**: [To be filled during first module implementation]

---

### Modification Policy

This roadmap (Version 2.0) is now **FROZEN** and serves as the implementation baseline.

**DO NOT modify this roadmap except under the Living Roadmap Protocol (Rule 5).**

#### Permitted Modifications Only:

1. **New dependencies discovered during implementation**
   - Update dependency analysis section
   - Document in "Roadmap Update Log" below

2. **Contract interpretation corrections**
   - Update API Contract Endpoints section
   - Document reason for correction

3. **Implementation blockers**
   - Document blocker in affected module
   - Propose resolution

4. **Scope adjustments required by findings**
   - Update module structure if needed
   - Document justification

#### Modification Process:

1. **Stop implementation**
2. **Document finding** in Roadmap Update Log
3. **Update affected sections** with tracked changes
4. **Get approval** for roadmap update
5. **Commit roadmap changes** with descriptive message
6. **Resume implementation** with updated plan

---

### Roadmap Update Log

**All updates to this frozen roadmap must be documented here.**

#### Update Log Format:
```markdown
### Update [YYYY-MM-DD HH:MM] - [Brief Description]

**Discovered During**: Module [X] - Stage [Y]

**Finding**: [Description]

**Impact**: [Affected modules/stages]

**Changes Made**:
- [Change 1]
- [Change 2]

**Justification**: [Why update was necessary]

**Approval**: [Approved by / Date]

**Commit**: [git commit hash]

---
```

#### Current Updates:

_No updates yet - roadmap frozen at Version 2.0_

---

## IMPLEMENTATION START

**Roadmap Version**: 2.0 (FROZEN)  
**Ready for Implementation**: ✅ YES  
**First Module**: Module 1 - Activity CRUD Operations  
**Engineering Rules**: All 6 rules mandatory  

**Proceed to Module 1 implementation following:**
1. 6-Stage implementation process
2. All engineering rules (1-6)
3. Safe Code Removal Protocol (Rule 6)
4. Git checkpoint workflow
5. Completion gates verification
6. Migration completion report generation

---

**END OF ROADMAP VERSION 2.0**

---

## Document Metadata

**Document**: Activity Management Module - Enhanced Migration Roadmap  
**Version**: 2.0  
**Status**: FROZEN (Implementation Baseline)  
**Created**: January 6, 2027  
**Frozen**: January 6, 2027  
**Source of Truth**: API Contract (API_contract.md)  
**Total Modules**: 9  
**Total Files Affected**: ~56  
**Engineering Rules**: 6 mandatory rules  
**Completion Gates**: TypeScript, ESLint, Build, Manual Testing, Safe Code Removal Protocol  

**Changes from Version 1.0**:
- Added comprehensive dependency analysis
- Added 6-stage implementation process
- Added 6 engineering rules
- Added Safe Code Removal Protocol (Rule 6)
- Added Migration Completion Report template
- Added Living Document Protocol
- Updated terminology to implementation-neutral language
- Froze as implementation baseline

**This roadmap may only be modified under Living Roadmap Protocol (Rule 5).**

---

### Rule 5: Living Document Protocol

**This roadmap is a living document.**

#### When to Update Roadmap

Update the roadmap immediately when:

1. **New Dependencies Discovered**
   - Found during implementation
   - Not identified in initial analysis
   - Document in dependency analysis section
   - Update affected module sections

2. **Contract Mismatches Found**
   - Current implementation differs from contract in unexpected way
   - Contract interpretation was incorrect
   - Contract has ambiguities requiring clarification
   - Update API Contract Endpoints section

3. **Removal Safety Issues**
   - Code marked for removal has active dependencies
   - Removal would break functionality
   - Need to refactor before removing
   - Update dependency analysis and staged tasks

4. **Scope Changes**
   - Module needs to be split into smaller modules
   - Module can be combined with another
   - New files discovered that need modification
   - Update module structure and file lists

5. **Implementation Blockers**
   - Cannot proceed due to missing information
   - Technical limitations discovered
   - Need additional research or planning
   - Document blocker and resolution plan

#### How to Update Roadmap

**Process**:
1. **Pause Implementation** - Stop current work
2. **Document Finding** - Write clear description of discovery
3. **Analyze Impact** - Identify which modules are affected
4. **Update Roadmap Sections** - Modify relevant parts of roadmap
5. **Update Current Module** - Adjust tasks and criteria if needed
6. **Update Future Modules** - Adjust dependencies and plans
7. **Commit Roadmap Changes** - Version control the update
8. **Resume Implementation** - Continue with updated plan

**Update Format**:
```markdown
## Roadmap Update Log

### Update [Date] - [Brief Description]

**Discovered During**: Module [X] - Stage [Y]

**Finding**: [What was discovered]

**Impact**: [Which modules/stages affected]

**Changes Made**:
- [Change 1 to roadmap]
- [Change 2 to roadmap]

**Reason**: [Why update was necessary]

**Decision**: [How to proceed]

---
```

#### Version Control for Roadmap

```bash
# After updating roadmap
git add ACTIVITY_MODULE_MIGRATION_ROADMAP_ENHANCED.md
git commit -m "docs: update migration roadmap - [reason]

[Detailed description of what changed and why]

Affected modules: [list]"
```

---

## Engineering Rules Summary

| Rule | Summary | Mandatory |
|------|---------|-----------|
| 1 | Use symbol names, not line numbers | ✅ YES |
| 2 | Verify contract compliance before modifying | ✅ YES |
| 3 | Four-step removal safety protocol | ✅ YES |
| 4 | Generate completion report after each module | ✅ YES |
| 5 | Update roadmap when discoveries made | ✅ YES |
| 6 | Safe Code Removal Protocol (all gates must pass) | ✅ YES |

**Failure to follow these rules may result in**:
- Code removal that breaks functionality
- Unnecessary modifications to compliant code
- Incomplete or incorrect migration
- Lost documentation of changes
- Inability to track progress

---

### Rule 6: Safe Code Removal Protocol

**CRITICAL: No irreversible code deletion should occur until ALL conditions are met.**

#### Mandatory Conditions for Code Removal

Code marked as "candidate for removal" must pass ALL of the following gates before final deletion:

1. **✅ Dependency Analysis Complete**
   - All direct references identified
   - All indirect dependencies mapped
   - Call chain documented
   - Impact assessment completed

2. **✅ Project-Wide Reference Search Complete**
   - Global grep search performed for all symbols
   - All references documented
   - Zero active references confirmed
   - Search results archived for verification

3. **✅ TypeScript Compilation Passes**
   ```bash
   npm run type-check
   # OR
   tsc --noEmit
   ```
   - Zero type errors
   - All imports resolve
   - No unused type warnings (related to removal)

4. **✅ ESLint Passes**
   ```bash
   npm run lint
   ```
   - Zero linting errors
   - No unused variable warnings (related to removal)
   - No import errors

5. **✅ Build Succeeds**
   ```bash
   npm run build
   ```
   - Build completes successfully
   - No build-time errors
   - No chunk errors or module resolution failures

6. **✅ Acceptance Criteria Pass**
   - All module acceptance criteria verified
   - Manual testing completed
   - No console errors in development mode
   - Network requests functioning correctly

#### Implementation Process

**Phase 1: Mark for Removal** (Reversible)
- Add `@deprecated` JSDoc tag
- Add console warning in code
- Update documentation
- Code remains functional

**Phase 2: Disable Usage** (Reversible)
- Comment out code (don't delete)
- Remove from exports
- Test with code disabled
- Verify no breakage

**Phase 3: Final Deletion** (Irreversible)
- Only after ALL 6 gates pass
- Remove code completely
- Remove tests for deleted code
- Remove from all files
- Commit with detailed message

#### Safety Levels

- 🟢 **CANDIDATE FOR REMOVAL**: Not in contract, analysis pending
- 🟡 **REMOVAL PENDING VERIFICATION**: Analysis complete, gates pending
- 🟠 **READY FOR REMOVAL**: All gates passed, final approval needed
- 🔴 **DO NOT REMOVE**: In contract or has active dependencies

#### Rollback Protocol

If removal causes issues:
```bash
# Immediate rollback
git revert [commit-hash]

# Or restore from checkpoint
git checkout activity-migration-module-[X]~1 -- [file-path]
```

**Never proceed to next module if removal caused issues.**

---

## Engineering Rules

### Rule 1: Symbol-Based Code Location (No Line Numbers)

❌ **NEVER DO THIS**:
```
"Remove deleteActivity() method at line 96"
"Update type at line 240"
```

✅ **ALWAYS DO THIS**:
```
"Locate and remove the deleteActivity() method in activity-management-service.ts"
"Locate and update the Activity interface in activity.ts"
"Search for useDeleteActivity hook definition in use-activity-management.ts"
```

**Rationale**: Line numbers change frequently. Symbol names are stable identifiers.

**Implementation**:
- Use symbol search to locate functions, hooks, types, and components
- Use fuzzy file search to locate files
- Use grep search to find all references
- Never hardcode line numbers in instructions or documentation

---

### Rule 2: Contract Compliance Before Modification

**Before modifying ANY file, follow this workflow**:

1. **Read the file**
   ```
   Read the current implementation
   ```

2. **Compare against API Contract**
   ```
   Does the current implementation already match the contract?
   ```

3. **Decision**
   - ✅ If compliant: Skip modification, document as "Already compliant"
   - 🔄 If non-compliant: Proceed with modification
   - ❓ If unclear: Document the ambiguity, seek clarification

**Example**:
```
Before updating createActivity():
1. Read current implementation
2. Compare request payload against contract CreateActivityRequest
3. Compare response handling against contract Activity response
4. If both match → Skip modification
5. If mismatch → Document differences and update
```

**Benefits**:
- Prevents unnecessary changes
- Reduces risk of introducing bugs
- Preserves working code
- Speeds up implementation

---

### Rule 3: Safe Code Removal Protocol

**Before removing ANY code, execute this 4-step protocol**:

#### Step 1: Contract Verification
```
Is this code required by the API Contract?
- If YES → Do NOT remove (it's required)
- If NO → Proceed to Step 2
```

#### Step 2: Dependency Analysis
```
Run project-wide reference search:
- grep_search for the symbol name
- Document all references found
- Analyze each reference location
```

#### Step 3: Dependency Assessment
```
For each reference found:
- Is it in a test file? (can be removed)
- Is it in another obsolete method? (remove together)
- Is it in active code? (unsafe to remove)
- Is it exported but unused? (can be removed)
```

#### Step 4: Removal Decision
```
If ALL references are:
- Test files, OR
- Other obsolete code, OR
- Unused exports
THEN: Safe to remove
ELSE: DO NOT remove (or mark as deprecated)
```

**Example**:
```
Removing deleteActivity():

Step 1: Contract check
- Not in API Contract ✓

Step 2: Reference search
- Found in: service test, hook, component
- Total: 4 references

Step 3: Dependency assessment
- activity-management-service.test.ts (test) ✓
- use-activity-management.ts (hook, also obsolete) ✓
- hooks/index.ts (export, unused after hook removal) ✓
- AdminActivityDetailPage.tsx (active UI) ⚠️

Step 4: Decision
- Must remove UI usage first
- Then remove hook
- Then remove service method
- Finally remove test
```

---

### Rule 4: Migration Completion Report

**After EVERY completed module, generate a structured report**:

```markdown
# Migration Completion Report - Module X

## Module Information
**Module Name**: [e.g., Activity CRUD Operations]
**Module Number**: [e.g., 1 of 9]
**Completion Date**: [ISO 8601 date]
**Implementation Time**: [actual time spent]

## Files Modified

### Services (X files)
- `path/to/service.ts`
  - Modified: functionA(), functionB()
  - Removed: obsoleteFunction()
  - Added: newFunction()

### Hooks (X files)
- `path/to/hooks.ts`
  - Modified: useHookA(), useHookB()
  - Removed: useObsoleteHook()
  - Added: useNewHook()

### Types (X files)
- `path/to/types.ts`
  - Modified: TypeA, TypeB
  - Removed: ObsoleteType
  - Added: NewType

### Components (X files)
- `path/to/Component.tsx`
  - Modified: ComponentA, ComponentB
  - Removed: delete button, obsolete form field
  - Added: new validation

### Tests (X files)
- `path/to/test.ts`
  - Modified: testA, testB
  - Removed: obsolete tests
  - Added: new tests

## API Changes

### Endpoints Modified
- `POST /activities` - ✅ Verified compliant
- `GET /activities` - ✅ Verified compliant
- `PATCH /activities/{id}` - ✅ Verified compliant

### Endpoints Removed
- `DELETE /activities/{id}` - ❌ Not in contract, removed

### Endpoints Added
- None for this module

## Code Changes Summary

### Removed Code
- Service methods: deleteActivity()
- Hooks: useDeleteActivity()
- Exports: useDeleteActivity from hooks/index.ts
- UI elements: Delete button in AdminActivityDetailPage
- Tests: deleteActivity test block

### Added Code
- None for this module

### Modified Code
- Verified createActivity() matches contract
- Verified updateActivity() matches contract

## Acceptance Criteria Status

- [x] deleteActivity() method removed from service
- [x] deleteActivity test removed
- [x] useDeleteActivity() hook removed
- [x] useDeleteActivity export removed from index
- [x] Delete import removed from AdminActivityDetailPage
- [x] Delete mutation variable removed
- [x] Delete UI elements removed
- [x] Activity interfaces verified against contract
- [x] Create/update forms send correct payload
- [x] TypeScript compiles without errors
- [x] ESLint passes without errors
- [x] Build succeeds
- [x] No references to obsolete code remain

## Build Status

### TypeScript Compilation
```
✅ PASS - 0 errors, 0 warnings
Command: npm run type-check
```

### ESLint
```
✅ PASS - 0 errors, 0 warnings
Command: npm run lint
```

### Build
```
✅ PASS - Build completed successfully
Command: npm run build
Output: dist/ directory generated
```

## Git Information

**Branch**: activity-migration-module-1
**Commit Hash**: [full commit hash]
**Commit Message**: 
```
feat: complete activity CRUD migration (module 1)

- Remove deleteActivity method and hook (not in API contract)
- Verify CRUD operations match contract
- Update admin UI to remove delete functionality
- All tests passing, build successful
```

## Issues Encountered

### Issue 1: [Description if any]
**Problem**: [What went wrong]
**Solution**: [How it was resolved]
**Impact**: [Effect on timeline or approach]

### No issues encountered ✅

## Roadmap Updates

### Changes Made to Roadmap
- None - implementation matched roadmap exactly

OR

- Updated dependency analysis for [item]
- Added new file [filename] to modification list
- Discovered contract deviation in [endpoint]

## Next Steps

- [x] Module 1 complete and verified
- [ ] Review completion report
- [ ] Approve to proceed to Module 2
- [ ] Begin Module 2: Activity Lifecycle

## Sign-Off

**Implemented By**: [Agent/Developer]
**Reviewed By**: [Pending]
**Approved By**: [Pending]
**Status**: ✅ COMPLETE & AWAITING REVIEW
```

---

### Rule 5: Living Roadmap Principle

**This roadmap is a living document. Update it whenever reality diverges from the plan.**

#### When to Update the Roadmap

1. **New Dependencies Discovered**
   ```
   During implementation, if you discover:
   - Additional files that need modification
   - New dependencies not in original analysis
   - Missing references in dependency chain
   
   THEN:
   - Document the discovery in current module
   - Update the module's file list
   - Update dependency analysis
   - Note in completion report
   ```

2. **Contract Mismatches Found**
   ```
   During implementation, if you discover:
   - API Contract ambiguity
   - Frontend implementation that contradicts contract
   - Undocumented endpoints being used
   
   THEN:
   - STOP implementation
   - Document the mismatch
   - Update roadmap with findings
   - Seek clarification before proceeding
   ```

3. **Unexpected Breaking Changes**
   ```
   During implementation, if you discover:
   - Removing code breaks more than documented
   - Cross-module dependencies not identified
   - Type changes cascade unexpectedly
   
   THEN:
   - Document all breaking changes
   - Update affected module sections
   - Adjust dependency analysis
   - Update acceptance criteria
   ```

4. **Implementation Complexity Changes**
   ```
   During implementation, if complexity is:
   - Higher than expected (more files/changes)
   - Lower than expected (already compliant)
   
   THEN:
   - Update file count in module overview
   - Document why complexity changed
   - Adjust subsequent module estimates if needed
   ```

#### How to Update the Roadmap

**Format for Roadmap Updates**:
```markdown
## Roadmap Update Log

### Update #1 - [Date] - Module X
**Reason**: [Why update was needed]
**Changes**:
- Added file: [filename] - [reason]
- Removed file: [filename] - [reason]  
- Updated dependency: [description]
- Clarified acceptance criteria: [description]

**Impact**: [Effect on this module or future modules]
```

**Example**:
```markdown
## Roadmap Update Log

### Update #1 - 2027-01-07 - Module 1
**Reason**: Discovered AdminActivityPage also uses deleteActivity
**Changes**:
- Added file: src/pages/admin/AdminActivityPage.tsx to modification list
- Updated dependency analysis for deleteActivity to include list view
- Added acceptance criteria: "Remove delete button from activity list view"

**Impact**: Module 1 complexity slightly increased (1 additional file)
```

#### Update Protocol

1. **Document First**
   - Write the update in the Roadmap Update Log section
   - Explain why the update is needed
   - List all changes being made

2. **Update Affected Sections**
   - Update module file lists
   - Update dependency analysis
   - Update acceptance criteria
   - Update stage tasks

3. **Communicate**
   - Note the update in the completion report
   - Highlight if it affects future modules
   - Flag if clarification is needed

4. **Version Control**
   - Commit roadmap updates separately
   - Clear commit message explaining the update
   - Link to discovery that prompted update

---

## Engineering Checklist (Before Each Module)

Before starting implementation of ANY module, verify:

- [ ] I will locate code by symbol name, never by line number
- [ ] I will check contract compliance before modifying any file
- [ ] I will follow the 4-step removal protocol for all deletions
- [ ] I will generate a completion report after this module
- [ ] I will update the roadmap if I discover new information
- [ ] I understand the acceptance criteria for this module
- [ ] I have reviewed the dependency analysis
- [ ] I am ready to execute all 6 stages systematically

**If any checkbox is unclear, STOP and seek clarification.**

---

## Module Overview

| # | Module Name | Endpoints | Files | Priority |
|---|-------------|-----------|-------|----------|
| 1 | Activity CRUD | 4 | 7 | 🔴 HIGH |
| 2 | Activity Lifecycle | 3 | 5 | 🟡 MEDIUM |
| 3 | Assignment Management | 5 | 8 | 🔴 HIGH |
| 4 | Progress Tracking | 3 | 6 | 🟡 MEDIUM |
| 5 | Evidence Management | 4 | 7 | 🔴 HIGH |
| 6 | Review Workflow | 5 | 6 | 🟡 MEDIUM |
| 7 | Activity Templates | 6 | 9 | 🔴 HIGH |
| 8 | Activity Reports | 4 | 4 | 🟡 MEDIUM |
| 9 | Activity History | 3 | 4 | 🟢 LOW |

---

## Implementation Stages (Per Module)

Each module follows 6 stages:

### Stage 1: Analysis
- Review API Contract requirements
- Identify all files to modify
- Analyze dependencies
- Document removal safety

### Stage 2: Types
- Update TypeScript interfaces
- Add new types as needed
- Mark obsolete types as deprecated
- Ensure type safety

### Stage 3: Services
- Update service methods
- Add new endpoints
- Remove/deprecate obsolete methods
- Verify request/response structures

### Stage 4: Hooks
- Update React Query hooks
- Add new hooks
- Remove/deprecate obsolete hooks
- Fix cache invalidation

### Stage 5: UI Components
- Update components to use new hooks
- Remove obsolete UI elements
- Update forms and displays
- Fix navigation and routing

### Stage 6: Cleanup
- Remove all obsolete code
- Remove unused imports
- Update tests
- Verify no dead references

---

## Git Workflow (Per Module)

```
1. Create checkpoint branch
   git checkout -b activity-migration-module-X
   
2. Implement module (6 stages)
   - Analysis
   - Types
   - Services
   - Hooks
   - UI Components
   - Cleanup

3. Run TypeScript compiler
   npm run type-check (or tsc --noEmit)
   
4. Run Linter
   npm run lint
   
5. Run Build
   npm run build
   
6. Manual verification
   - Test affected UI flows
   - Verify no console errors
   - Check network requests

7. Commit with descriptive message
   git add .
   git commit -m "feat: complete activity migration module X - [module name]"
   
8. Merge to main (after approval)
   git checkout main
   git merge activity-migration-module-X
```

---

## Completion Gates

A module is considered complete ONLY when ALL criteria are met:

### ✅ Code Quality Gates
- [ ] TypeScript compiles without errors (`npm run type-check`)
- [ ] ESLint passes without errors (`npm run lint`)
- [ ] Build succeeds without errors (`npm run build`)
- [ ] No obsolete code references remain
- [ ] All acceptance criteria satisfied

### ✅ Functional Gates
- [ ] All obsolete methods removed or deprecated
- [ ] All new endpoints implemented
- [ ] All hooks updated with correct cache keys
- [ ] UI components use correct hooks
- [ ] No console errors in development mode

### ✅ Documentation Gates
- [ ] Acceptance criteria checklist complete
- [ ] Git commit message clear and descriptive
- [ ] Breaking changes documented (if any)

---

## MODULE 1: Activity CRUD Operations

### Objective
Align basic Activity CRUD operations with the API Contract. Remove unsupported delete operation.

### API Contract Endpoints
1. `POST /activities` - Create activity ✅ Already Compatible
2. `GET /activities` - List activities with filters ✅ Already Compatible  
3. `GET /activities/{activityId}` - Get single activity ✅ Already Compatible
4. `PATCH /activities/{activityId}` - Update activity ✅ Already Compatible
5. ~~`DELETE /activities/{id}`~~ - **NOT in contract** ❌ Remove

---

### Dependency Analysis: Obsolete Items

#### 1. Service Method: `deleteActivity()`

**Location**: `src/services/activity-management-service.ts:96`

**Direct References Found** (4 locations):
1. `src/services/activity-management-service.test.ts:148` - Test file
2. `src/hooks/use-activity-management.ts:329` - Hook implementation
3. `src/pages/admin/AdminActivityDetailPage.tsx:14` - Import statement
4. `src/pages/admin/AdminActivityDetailPage.tsx:48` - Hook usage

**Call Chain**:
```
deleteActivity() (service)
  └─> useDeleteActivity() (hook)
      └─> AdminActivityDetailPage (component)
          - Imported but usage in component needs verification
```

**Safety Assessment**: 🟢 **CANDIDATE FOR REMOVAL**
- Only used in 1 UI component (AdminActivityDetailPage)
- No other service methods depend on it
- No cross-module dependencies
- Test file will be updated
- Requires completion of Safe Code Removal Protocol

**Planned Removal Impact**:
- AdminActivityDetailPage will need delete button removed (if present)
- useDeleteActivity hook will be marked for removal
- Hook export in index.ts will be removed
- Test file will be updated
- Final removal pending all completion gates

---

#### 2. Hook: `useDeleteActivity()`

**Location**: `src/hooks/use-activity-management.ts:325`

**Direct References Found** (2 locations):
1. `src/hooks/index.ts:61` - Hook export
2. `src/pages/admin/AdminActivityDetailPage.tsx:14` - Import and usage

**Dependent Components**:
- `AdminActivityDetailPage` - Uses `deleteMutation` variable

**Safety Assessment**: 🟢 **CANDIDATE FOR REMOVAL**
- Only 1 component uses this hook
- No other hooks depend on it
- Requires completion of Safe Code Removal Protocol

**Planned Removal Steps**:
1. Remove hook definition from `use-activity-management.ts`
2. Remove export from `hooks/index.ts`
3. Remove import from `AdminActivityDetailPage`
4. Remove `deleteMutation` variable usage
5. Remove any delete UI elements
6. Verify all completion gates pass before final deletion

---

### Implementation Stages

#### Stage 1: Analysis ✅
- Review endpoints against API Contract
- Confirm deleteActivity is not in contract
- Identify all references (completed above)
- Verify safe removal (confirmed)

#### Stage 2: Types
**Files**: `src/types/activity.ts`

**Tasks**:
- [ ] Verify `Activity` interface matches contract
- [ ] Verify `CreateActivityRequest` interface matches contract
- [ ] Verify `UpdateActivityRequest` interface matches contract
- [ ] Verify `ActivityListResponse` interface matches contract
- [ ] Verify `ActivityFilters` interface matches contract

**No type removals needed for this module**

#### Stage 3: Services
**Files**: `src/services/activity-management-service.ts`, `src/services/activity-management-service.test.ts`

**Tasks**:
- [ ] Mark `deleteActivity()` method for removal (candidate for removal per analysis)
- [ ] Mark `deleteActivity` test block for removal
- [ ] Verify `listActivities()` request/response format matches contract
- [ ] Verify `getActivity()` request/response format matches contract
- [ ] Verify `createActivity()` request/response format matches contract
- [ ] Verify `updateActivity()` request/response format matches contract
- [ ] Final removal of deleteActivity pending completion gates

#### Stage 4: Hooks
**Files**: `src/hooks/use-activity-management.ts`, `src/hooks/index.ts`

**Tasks**:
- [ ] Mark `useDeleteActivity()` hook for removal (candidate per analysis)
- [ ] Remove `useDeleteActivity` export from `hooks/index.ts`
- [ ] Verify `useActivityList()` hook matches contract
- [ ] Verify `useActivity()` hook matches contract
- [ ] Verify `useCreateActivity()` hook matches contract
- [ ] Verify `useUpdateActivity()` hook matches contract
- [ ] Ensure cache invalidation is correct for all hooks
- [ ] Final removal of useDeleteActivity pending completion gates

#### Stage 5: UI Components
**Files**: 
- `src/pages/admin/AdminActivityDetailPage.tsx`
- `src/pages/admin/AdminActivityPage.tsx`
- `src/pages/admin/AdminActivityEditPage.tsx`
- `src/pages/admin/AdminActivityCreatePage.tsx`

**Tasks**:
- [ ] Remove `useDeleteActivity` import from AdminActivityDetailPage
- [ ] Remove `deleteMutation` variable from AdminActivityDetailPage
- [ ] Search for delete buttons/actions in AdminActivityDetailPage
- [ ] Disable or remove delete UI elements (if present)
- [ ] Search for delete buttons in AdminActivityPage list view
- [ ] Disable or remove delete UI elements from list view (if present)
- [ ] Verify create form uses correct payload per contract
- [ ] Verify edit form uses correct payload per contract
- [ ] UI changes complete, pending final code removal gates

#### Stage 6: Cleanup
**Tasks**:
- [ ] Run Safe Code Removal Protocol (Rule 6)
- [ ] Verify dependency analysis complete
- [ ] Run project-wide search for "deleteActivity" symbols
- [ ] Run project-wide search for "useDeleteActivity" symbols
- [ ] Verify TypeScript passes (npm run type-check)
- [ ] Verify ESLint passes (npm run lint)
- [ ] Verify build succeeds (npm run build)
- [ ] Only after all gates pass: finalize code removal
- [ ] Remove unused imports in affected files
- [ ] Verify zero references to deleted symbols remain

---

### Files to Modify (Summary)

**Services** (2 files):
- `src/services/activity-management-service.ts` - Remove deleteActivity method
- `src/services/activity-management-service.test.ts` - Remove delete test

**Hooks** (2 files):
- `src/hooks/use-activity-management.ts` - Remove useDeleteActivity hook
- `src/hooks/index.ts` - Remove export

**Types** (1 file):
- `src/types/activity.ts` - Verify types (no removals)

**Admin Pages** (4 files):
- `src/pages/admin/AdminActivityPage.tsx` - Remove delete UI (if exists)
- `src/pages/admin/AdminActivityDetailPage.tsx` - Remove delete hook and UI
- `src/pages/admin/AdminActivityEditPage.tsx` - Verify update form
- `src/pages/admin/AdminActivityCreatePage.tsx` - Verify create form

---

### Acceptance Criteria

- [ ] `deleteActivity()` method marked for removal, removal pending gates
- [ ] `deleteActivity` test marked for removal
- [ ] `useDeleteActivity()` hook marked for removal, removal pending gates
- [ ] `useDeleteActivity` export removed from hooks index
- [ ] Delete import removed from AdminActivityDetailPage
- [ ] Delete mutation variable removed from AdminActivityDetailPage
- [ ] Delete UI elements disabled or removed from admin pages
- [ ] Activity interfaces verified against contract (no changes if compliant)
- [ ] Create/update forms verified to send correct payload per contract
- [ ] Safe Code Removal Protocol (Rule 6) completed
- [ ] TypeScript compiles without errors (npm run type-check)
- [ ] ESLint passes without errors (npm run lint)
- [ ] Build succeeds (npm run build)
- [ ] Project-wide reference search confirms zero references to deleted code
- [ ] All completion gates passed before final code removal

---

### Git Checkpoint

**Before Module 1**:
```bash
git checkout -b activity-migration-module-1
git add .
git commit -m "checkpoint: before activity CRUD migration (module 1)"
```

**After Module 1**:
```bash
# After all stages complete and all completion gates pass
git add .
git commit -m "feat: complete activity CRUD migration (module 1)

- Mark deleteActivity method and hook for removal (not in API contract)
- Complete Safe Code Removal Protocol (Rule 6)
- Verify CRUD operations match contract (no changes needed if compliant)
- Update admin UI to disable delete functionality
- All completion gates passed: TypeScript, ESLint, build, manual testing"
```

---


---

## Roadmap Status & Readiness

### Current Version
**Version**: 2.0 (Enhanced with Engineering Rules)  
**Last Updated**: January 6, 2027  
**Status**: 📋 READY FOR IMPLEMENTATION

### What's Included

✅ **9 Modular Implementation Plans**
- Each module is independent and self-contained
- Complete dependency analysis for obsolete code
- Staged execution (6 stages per module)
- Clear acceptance criteria

✅ **Comprehensive Engineering Rules**
1. Symbol-based code location (no line numbers)
2. Contract compliance verification before modification
3. 4-step safe code removal protocol
4. Structured completion reports after each module
5. Living roadmap principle with update protocol

✅ **Quality Gates**
- TypeScript compilation gates
- ESLint gates
- Build success gates
- Functional verification gates
- Documentation gates

✅ **Git Workflow**
- Checkpoint before each module
- Commit after each module
- Clear commit message templates
- Branch naming conventions

### What's NOT Included

❌ **No Code Implementation**
- This is a planning document only
- No code has been generated or modified
- Implementation awaits approval

❌ **No Backend Verification**
- Frontend implements contract exactly as specified
- No runtime testing against backend
- Backend compliance is out of scope

❌ **No Time Estimates**
- Removed per requirements
- Implementation time will be tracked in completion reports

### Prerequisites for Implementation

Before starting Module 1, ensure:

1. **✅ API Contract Available**
   - Finalized API Contract document accessible
   - Contract covers all Activity Management endpoints
   - No ambiguities in contract definitions

2. **✅ Development Environment Ready**
   - TypeScript compiler working (`npm run type-check`)
   - ESLint configured and working (`npm run lint`)
   - Build process working (`npm run build`)
   - Git configured with proper branch access

3. **✅ Roadmap Approved**
   - All 9 modules reviewed and approved
   - Engineering rules understood and accepted
   - Dependency analysis verified
   - Completion report format approved

4. **✅ Implementation Authority**
   - Permission to modify source code
   - Permission to remove obsolete code
   - Permission to update types and interfaces
   - Permission to commit changes

### Implementation Readiness Checklist

- [x] Roadmap structure complete
- [x] All 9 modules defined with objectives
- [x] Dependency analysis complete for Module 1
- [x] Engineering rules documented
- [x] Completion report template created
- [x] Git workflow documented
- [x] Acceptance criteria defined
- [x] Completion gates defined
- [ ] **AWAITING: Final approval to begin Module 1**

### Next Action

**Awaiting approval to begin implementation of Module 1: Activity CRUD Operations**

Once approved, implementation will proceed as follows:
1. Create git checkpoint branch
2. Execute 6 stages (Analysis → Types → Services → Hooks → UI → Cleanup)
3. Run all completion gates (TypeScript, ESLint, Build)
4. Generate Module 1 Completion Report
5. Commit with descriptive message
6. Submit for review before proceeding to Module 2

---

## Roadmap Update Log

*This section will be populated as updates are made during implementation*

**No updates yet - roadmap is in initial approved state**

---

**END OF ENHANCED ROADMAP**

**Version**: 2.0  
**Status**: 📋 READY FOR IMPLEMENTATION  
**Approval Status**: ⏸️ AWAITING FINAL APPROVAL  

