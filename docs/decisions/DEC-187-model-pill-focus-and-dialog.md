---
id: DEC-187
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#92 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-302, RES-303] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-187: The model pill takes the focus and opens the Model dialog

Peter settled the model pill in the keyboard focus prototype and approved its final version 5.0 on 2026-12-02; DEC-185 makes that version the reference (RES-303, part "Final reference (version 5.0)"). He then decided two side effects in the question dialog.

- The model pill is a focus stop. Its hints: `enter` open, `f` fast mode (only while fast mode is available and the model is not Haiku), `esc` close, `ctrl+x s` toggle.
- Enter opens the dialog "Model" with three segment controls, each with its label above: model (Haiku 5.5, Sonnet 5.5, Opus 5.5, Fable 5.2), effort (low, medium, high, xhigh, max), and fast mode (on, off; only while fast mode is available, and disabled while Haiku is chosen). Left and Right wrap around. Enter applies with no confirmation, closes the dialog and gives the prompt the focus again.
- The calls (RES-302): `$.config.set` of `model`; the `/effort <level>` command; `$.config.set` of `fast`. `/model` and a bare `/fast` are not used, because they open a question.
- **Model as default:** a model change also saves that model as the default for new sessions. Peter accepted it: "Yes, save as default".
- **Effort before the first turn:** DEC-151's chain gets a last step: with no Welcome text and no saved level, the effort segment shows `medium`, the default of each model (RES-302). Peter: "Add \"medium\" as last step". This changes DEC-151.

Rejected: a model change for this session only through `turn.step` (the header and `/model` would show the old model).

Changed by DEC-195 on 2026-12-02: the Model dialog opens with the effort level of the model pill and keeps no effort level of its own. The chain of the effort level changes as the last line of DEC-151 says (SPEC-010 R2.3 and R16.9).
