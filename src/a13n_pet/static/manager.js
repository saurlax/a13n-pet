import {
  Button,
  createElement,
  HostIcon,
  Input,
  ModalFrame,
  SettingsRow,
  SettingsSection,
  Switch,
  useApp,
  useEffect,
  useHostActions,
  useHostContext,
  useState,
} from "@a13n/harness-ui";
import {
  DEFAULT_SPECIES_ID,
  getSpecies,
  listSpecies,
  speciesName,
} from "./catalog.js";
import {
  sendPetCommand,
  usePetRuntimePoses,
  usePetStore,
} from "./store.js";

const SLEEP_PRESETS = [
  { value: 0, en: "Off", zh: "关闭" },
  { value: 60_000, en: "1m", zh: "1分" },
  { value: 90_000, en: "90s", zh: "90秒" },
  { value: 180_000, en: "3m", zh: "3分" },
  { value: 300_000, en: "5m", zh: "5分" },
];

const ANCHOR_OPTIONS = [
  { value: "left", en: "Left", zh: "左下" },
  { value: "center", en: "Center", zh: "居中" },
  { value: "right", en: "Right", zh: "右下" },
];

const POSE_LABELS = {
  walk: { en: "Walking", zh: "巡逻" },
  idle: { en: "Idle", zh: "待机" },
  sleep: { en: "Sleeping", zh: "睡觉" },
  reading: { en: "Thinking", zh: "思考" },
  writing: { en: "Streaming", zh: "输出" },
  searching: { en: "Tool", zh: "工具" },
  waiting: { en: "Waiting", zh: "等待" },
  error: { en: "Error", zh: "异常" },
  held: { en: "Held", zh: "拎起" },
  dragging: { en: "Dragging", zh: "拖拽" },
  falling: { en: "Landing", zh: "落地" },
  wave: { en: "Waving", zh: "招手" },
  stomp: { en: "Stomping", zh: "跺脚" },
  bite: { en: "Playful", zh: "互动" },
};

function isZh(language) {
  return typeof language === "string" && language.toLowerCase().startsWith("zh");
}

function t(language, en, zh) {
  return isZh(language) ? zh : en;
}

function poseLabel(pose, visible, stageVisible, language) {
  if (!stageVisible || !visible) return t(language, "Hidden", "已隐藏");
  const entry = POSE_LABELS[pose];
  if (!entry) return t(language, "Idle", "待机");
  return isZh(language) ? entry.zh : entry.en;
}

function poseTone(pose, visible, stageVisible) {
  if (!stageVisible || !visible) return "muted";
  if (pose === "error") return "error";
  if (pose === "waiting") return "warn";
  if (pose === "reading" || pose === "writing" || pose === "searching") return "busy";
  if (pose === "sleep") return "muted";
  return "active";
}

export function SidebarPetBadge() {
  const { language } = useHostContext();
  const { state } = usePetStore(language);
  const activeCount = state.stageVisible
    ? state.pets.filter((pet) => pet.visible).length
    : 0;
  if (activeCount <= 0) return null;
  return String(activeCount);
}

function PetEditModal({
  pet,
  stageVisible,
  livePose,
  language,
  onClose,
  onUpdate,
  onRemove,
}) {
  const app = useApp();
  const zh = isZh(language);
  const species = pet ? getSpecies(pet.speciesId) : getSpecies(DEFAULT_SPECIES_ID);
  const activeOnStage = Boolean(pet && stageVisible && pet.visible);
  const displayName = pet
    ? pet.name.trim() || speciesName(species, language)
    : "";

  return createElement(
    ModalFrame,
    {
      open: Boolean(pet),
      onOpenChange: (open) => {
        if (!open) onClose();
      },
      title: displayName || t(language, "Edit pet", "编辑宠物"),
      closeLabel: t(language, "Close", "关闭"),
      size: "md",
      footer:
        pet &&
        createElement(
          "div",
          { className: "a13n-pet-modal-footer" },
          createElement(
            Button,
            {
              size: "sm",
              variant: "destructive-outline",
              onClick: () => {
                onRemove(pet.id);
                onClose();
              },
            },
            t(language, "Remove", "移除"),
          ),
          createElement(
            Button,
            { size: "sm", onClick: onClose },
            t(language, "Done", "完成"),
          ),
        ),
    },
    pet &&
      createElement(
        "div",
        { className: "a13n-pet-modal-body" },
        createElement(
          "div",
          { className: "a13n-pet-modal-hero" },
          createElement(
            "div",
            { className: "a13n-pet-modal-hero-left" },
            createElement(
              "div",
              { className: "a13n-pet-avatar" },
              createElement("img", {
                src: app.assetUrl(species.sprites.idle),
                alt: "",
              }),
            ),
            createElement(
              "div",
              { className: "a13n-pet-info" },
              createElement(
                "span",
                { className: "a13n-pet-name" },
                speciesName(species, language),
              ),
              createElement(
                "span",
                { className: "a13n-pet-status" },
                createElement("span", {
                  className: "a13n-pet-dot",
                  "data-tone": poseTone(livePose, pet.visible, stageVisible),
                  "aria-hidden": true,
                }),
                poseLabel(livePose, pet.visible, stageVisible, language),
              ),
            ),
          ),
          createElement(
            "div",
            { className: "a13n-pet-actions" },
            createElement(
              Button,
              {
                size: "xs",
                variant: "outline",
                disabled: !activeOnStage,
                onClick: () => sendPetCommand(pet.id, "react"),
              },
              t(language, "React", "互动"),
            ),
            createElement(
              Button,
              {
                size: "xs",
                variant: "outline",
                disabled: !activeOnStage,
                onClick: () => onUpdate(pet.id, { sleeping: !pet.sleeping }),
              },
              pet.sleeping
                ? t(language, "Wake", "叫醒")
                : t(language, "Sleep", "哄睡"),
            ),
            createElement(
              Button,
              {
                size: "xs",
                variant: "outline",
                disabled: !activeOnStage,
                onClick: () => sendPetCommand(pet.id, "reset-position"),
              },
              t(language, "Reset pos", "归位"),
            ),
          ),
        ),

        createElement(
          "div",
          { className: "a13n-pet-field" },
          createElement(
            "label",
            { className: "a13n-pet-label", htmlFor: "a13n-pet-name-field" },
            t(language, "Name", "名称"),
          ),
          createElement(Input, {
            id: "a13n-pet-name-field",
            value: pet.name,
            placeholder: speciesName(species, language),
            maxLength: 32,
            onChange: (event) => onUpdate(pet.id, { name: event.target.value }),
            onBlur: (event) => {
              const trimmed = event.target.value.trim();
              onUpdate(pet.id, {
                name: trimmed || speciesName(species, language),
              });
            },
          }),
        ),

        createElement(
          "div",
          { className: "a13n-pet-field" },
          createElement(
            "div",
            { className: "a13n-pet-field-row" },
            createElement(
              "span",
              { className: "a13n-pet-label" },
              t(language, "Size", "尺寸"),
            ),
            createElement(
              "span",
              { className: "a13n-pet-value" },
              `${pet.size}px`,
            ),
          ),
          createElement("input", {
            className: "a13n-pet-range",
            type: "range",
            min: species.minSize,
            max: species.maxSize,
            step: 4,
            value: pet.size,
            "aria-label": t(language, "Size", "尺寸"),
            onChange: (event) =>
              onUpdate(pet.id, { size: Number(event.target.value) }),
          }),
        ),

        createElement(
          "div",
          { className: "a13n-pet-field-row" },
          createElement(
            "span",
            { className: "a13n-pet-label" },
            t(language, "Anchor", "位置"),
          ),
          createElement(
            "div",
            {
              className: "a13n-pet-pills",
              role: "group",
              "aria-label": t(language, "Anchor", "位置"),
            },
            ANCHOR_OPTIONS.map((option) =>
              createElement(
                Button,
                {
                  key: option.value,
                  size: "xs",
                  variant: pet.anchor === option.value ? "default" : "outline",
                  "aria-pressed": pet.anchor === option.value,
                  onClick: () => onUpdate(pet.id, { anchor: option.value }),
                },
                zh ? option.zh : option.en,
              ),
            ),
          ),
        ),

        createElement(
          "div",
          { className: "a13n-pet-field-row" },
          createElement(
            "span",
            { className: "a13n-pet-label" },
            t(language, "Patrol", "自由巡逻"),
          ),
          createElement(Switch, {
            checked: pet.patrol,
            "aria-label": t(language, "Patrol", "自由巡逻"),
            onCheckedChange: (patrol) => onUpdate(pet.id, { patrol }),
          }),
        ),

        createElement(
          "div",
          { className: "a13n-pet-field-row" },
          createElement(
            "span",
            { className: "a13n-pet-label" },
            t(language, "Activity sync", "状态联动"),
          ),
          createElement(Switch, {
            checked: pet.followActivity,
            "aria-label": t(language, "Activity sync", "状态联动"),
            onCheckedChange: (followActivity) =>
              onUpdate(pet.id, { followActivity }),
          }),
        ),
      ),
  );
}

function AddPetModal({ open, language, onClose, onAdd }) {
  const app = useApp();
  const speciesList = listSpecies();

  return createElement(
    ModalFrame,
    {
      open,
      onOpenChange: (next) => {
        if (!next) onClose();
      },
      title: t(language, "Add pet", "添加宠物"),
      closeLabel: t(language, "Close", "关闭"),
      size: "lg",
    },
    createElement(
      "div",
      { className: "a13n-pet-picker-grid" },
      speciesList.map((species) => {
        const name = speciesName(species, language);
        return createElement(
          "div",
          { key: species.id, className: "a13n-pet-picker-item" },
          createElement(
            "div",
            { className: "a13n-pet-picker-art" },
            createElement("img", {
              src: app.assetUrl(species.portrait ?? species.sprites.idle),
              alt: "",
              decoding: "async",
            }),
          ),
          createElement(
            "div",
            { className: "a13n-pet-picker-footer" },
            createElement("span", { className: "a13n-pet-picker-name" }, name),
            createElement(
              Button,
              {
                size: "icon",
                variant: "secondary",
                "aria-label": t(language, `Place ${name}`, `放置${name}`),
                onClick: () => {
                  onAdd(species.id);
                  onClose();
                },
              },
              createElement("span", { className: "a13n-pet-picker-plus", "aria-hidden": true }),
            ),
          ),
        );
      }),
    ),
  );
}

function PreferencesModal({
  open,
  state,
  language,
  onClose,
  onSetSleepAfterMs,
  onResetDefaults,
}) {
  const zh = isZh(language);

  return createElement(
    ModalFrame,
    {
      open,
      onOpenChange: (next) => {
        if (!next) onClose();
      },
      title: t(language, "Pet preferences", "偏好设置"),
      closeLabel: t(language, "Close", "关闭"),
      size: "md",
      footer: createElement(
        Button,
        { size: "sm", onClick: onClose },
        t(language, "Done", "完成"),
      ),
    },
    createElement(
      "div",
      { className: "a13n-pet-modal-body" },
      createElement(
        "div",
        { className: "a13n-pet-field-row" },
        createElement(
          "span",
          { className: "a13n-pet-label" },
          t(language, "Auto-sleep", "自动休眠"),
        ),
        createElement(
          "div",
          {
            className: "a13n-pet-pills",
            role: "group",
            "aria-label": t(language, "Auto-sleep", "自动休眠"),
          },
          SLEEP_PRESETS.map((preset) =>
            createElement(
              Button,
              {
                key: preset.value,
                size: "xs",
                variant:
                  state.sleepAfterMs === preset.value ? "default" : "outline",
                "aria-pressed": state.sleepAfterMs === preset.value,
                onClick: () => onSetSleepAfterMs(preset.value),
              },
              zh ? preset.zh : preset.en,
            ),
          ),
        ),
      ),
      createElement(
        "div",
        { className: "a13n-pet-field-row" },
        createElement(
          "span",
          { className: "a13n-pet-label" },
          t(language, "Restore defaults", "恢复默认"),
        ),
        createElement(
          Button,
          {
            size: "xs",
            variant: "outline",
            onClick: () => onResetDefaults(language),
          },
          t(language, "Reset", "重置"),
        ),
      ),
    ),
  );
}

export function PetManagerPage() {
  const app = useApp();
  const { language } = useHostContext();
  const {
    state,
    setStageVisible,
    setSleepAfterMs,
    addPet,
    updatePet,
    removePet,
    resetDefaults,
  } = usePetStore(language);
  const runtimePoses = usePetRuntimePoses();
  const [editingId, setEditingId] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const zh = isZh(language);

  const editingPet = state.pets.find((pet) => pet.id === editingId) ?? null;

  useEffect(() => {
    if (editingId && !editingPet) setEditingId(null);
  }, [editingId, editingPet]);

  const countLabel = zh
    ? `${state.pets.length} 只`
    : state.pets.length === 1
      ? "1 pet"
      : `${state.pets.length} pets`;

  return createElement(
    "div",
    { className: "a13n-pet-page" },
    createElement(
      "div",
      { className: "a13n-pet-page-inner" },
      createElement(
        "div",
        { className: "a13n-pet-topbar" },
        createElement(
          "span",
          { className: "a13n-pet-count" },
          countLabel,
        ),
        createElement(
          "div",
          { className: "a13n-pet-actions" },
          createElement(
            "label",
            { className: "a13n-pet-toggle-inline" },
            createElement("span", null, t(language, "Show", "显示")),
            createElement(Switch, {
              checked: state.stageVisible,
              "aria-label": t(language, "Show pets", "显示桌宠"),
              onCheckedChange: setStageVisible,
            }),
          ),
          createElement(
            Button,
            {
              size: "icon-sm",
              variant: "ghost",
              "aria-label": t(language, "Preferences", "偏好设置"),
              onClick: () => setPrefsOpen(true),
            },
            createElement(HostIcon, { name: "gear", size: 16 }),
          ),
          createElement(
            Button,
            {
              size: "sm",
              onClick: () => setAddOpen(true),
            },
            t(language, "+ Add", "+ 添加"),
          ),
        ),
      ),

      state.pets.length === 0
        ? createElement(
            "div",
            { className: "a13n-pet-empty" },
            createElement("span", null, t(language, "No pets yet", "暂无宠物")),
            createElement(
              Button,
              {
                size: "sm",
                onClick: () => setAddOpen(true),
              },
              t(language, "+ Add", "+ 添加"),
            ),
          )
        : createElement(
            "div",
            { className: "a13n-pet-list" },
            state.pets.map((pet) => {
              const species = getSpecies(pet.speciesId);
              const livePose = runtimePoses.get(pet.id);
              const activeOnStage = state.stageVisible && pet.visible;
              const displayName =
                pet.name.trim() || speciesName(species, language);

              return createElement(
                "div",
                {
                  key: pet.id,
                  className: "a13n-pet-row",
                  "data-hidden": String(!activeOnStage),
                },
                createElement(
                  "button",
                  {
                    type: "button",
                    className: "a13n-pet-row-trigger",
                    onClick: () => setEditingId(pet.id),
                  },
                  createElement(
                    "div",
                    { className: "a13n-pet-avatar" },
                    createElement("img", {
                      src: app.assetUrl(species.sprites.idle),
                      alt: "",
                    }),
                  ),
                  createElement(
                    "div",
                    { className: "a13n-pet-info" },
                    createElement(
                      "span",
                      { className: "a13n-pet-name" },
                      displayName,
                    ),
                    createElement(
                      "span",
                      { className: "a13n-pet-status" },
                      createElement("span", {
                        className: "a13n-pet-dot",
                        "data-tone": poseTone(
                          livePose,
                          pet.visible,
                          state.stageVisible,
                        ),
                        "aria-hidden": true,
                      }),
                      poseLabel(
                        livePose,
                        pet.visible,
                        state.stageVisible,
                        language,
                      ),
                    ),
                  ),
                ),
                createElement(Switch, {
                  checked: pet.visible,
                  "aria-label": zh ? `显示 ${displayName}` : `Show ${displayName}`,
                  onCheckedChange: (visible) => updatePet(pet.id, { visible }),
                }),
              );
            }),
          ),

      createElement(PetEditModal, {
        pet: editingPet,
        stageVisible: state.stageVisible,
        livePose: editingPet ? runtimePoses.get(editingPet.id) : null,
        language,
        onClose: () => setEditingId(null),
        onUpdate: updatePet,
        onRemove: removePet,
      }),

      createElement(AddPetModal, {
        open: addOpen,
        language,
        onClose: () => setAddOpen(false),
        onAdd: (speciesId) => addPet(speciesId, { language }),
      }),

      createElement(PreferencesModal, {
        open: prefsOpen,
        state,
        language,
        onClose: () => setPrefsOpen(false),
        onSetSleepAfterMs: setSleepAfterMs,
        onResetDefaults: resetDefaults,
      }),
    ),
  );
}

export function PetSettingsView() {
  const { language } = useHostContext();
  const actions = useHostActions();
  const { state, setStageVisible, setSleepAfterMs, resetDefaults } =
    usePetStore(language);
  const zh = isZh(language);

  return createElement(
    "div",
    { className: "a13n-pet-settings-inner" },
    createElement(
      SettingsSection,
      { title: t(language, "Pets", "宠物") },
      createElement(
        SettingsRow,
        { label: t(language, "Show overlay", "显示桌宠") },
        createElement(Switch, {
          checked: state.stageVisible,
          "aria-label": t(language, "Show overlay", "显示桌宠"),
          onCheckedChange: setStageVisible,
        }),
      ),
      createElement(
        SettingsRow,
        { label: t(language, "Auto-sleep", "自动休眠") },
        createElement(
          "div",
          {
            className: "a13n-pet-pills",
            role: "group",
            "aria-label": t(language, "Auto-sleep", "自动休眠"),
          },
          SLEEP_PRESETS.map((preset) =>
            createElement(
              Button,
              {
                key: preset.value,
                size: "xs",
                variant:
                  state.sleepAfterMs === preset.value ? "default" : "outline",
                "aria-pressed": state.sleepAfterMs === preset.value,
                onClick: () => setSleepAfterMs(preset.value),
              },
              zh ? preset.zh : preset.en,
            ),
          ),
        ),
      ),
      createElement(
        SettingsRow,
        { label: t(language, "Manage pets", "宠物列表") },
        createElement(
          Button,
          {
            size: "xs",
            variant: "outline",
            onClick: () => actions.navigateToAppPage("a13n-pet", "pets"),
          },
          t(language, "Open", "打开"),
        ),
      ),
      createElement(
        SettingsRow,
        { label: t(language, "Restore defaults", "恢复默认") },
        createElement(
          Button,
          {
            size: "xs",
            variant: "outline",
            onClick: () => resetDefaults(language),
          },
          t(language, "Reset", "重置"),
        ),
      ),
    ),
  );
}
