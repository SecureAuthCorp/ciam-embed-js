import { defineComponent, onBeforeUnmount, onMounted, watch } from "vue";
import type { DefineComponent, PropType, SlotsType, VNode } from "vue";
import { configKey } from "../configKey.js";
import { init } from "../loader.js";
import type { EmbedConfig } from "../generated/contract.js";

export interface SecureAuthEmbedProviderProps {
  config: EmbedConfig;
  /** Called when `init` rejects. Without it, the failure is logged with `console.error`. */
  onError?: (error: unknown) => void;
}

/**
 * Behaves like the React provider: children render immediately and upgrade in place once
 * `init` resolves; `init` re-runs when the config's values change, not on a fresh-but-equal
 * object; `tokenProvider` is reached through a stable wrapper and never triggers a re-init.
 * Give the provider a `:key` that changes with the signed-in identity to switch users.
 *
 * `onError` is a prop rather than an emit so the component can tell whether `@error` is
 * bound, and fall back to `console.error` when it isn't.
 */
// Annotated for the same reason as EmbedElementComponent: portable to Vue 3.3 consumers.
export const SecureAuthEmbedProvider: DefineComponent<SecureAuthEmbedProviderProps> = defineComponent({
  name: "SecureAuthEmbedProvider",
  props: {
    config: { type: Object as PropType<EmbedConfig>, required: true },
    onError: { type: Function as PropType<(error: unknown) => void>, default: undefined },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { slots }) {
    const tokenProvider: EmbedConfig["tokenProvider"] = () => props.config.tokenProvider();
    let cancelCurrent: (() => void) | undefined;

    function run() {
      cancelCurrent?.();
      let cancelled = false;
      cancelCurrent = () => {
        cancelled = true;
      };

      const { tokenProvider: _ignored, ...rest } = props.config;
      init({ ...rest, tokenProvider }).catch((error: unknown) => {
        if (cancelled) return;
        if (props.onError) {
          props.onError(error);
        } else {
          console.error(error);
        }
      });
    }

    // Started in onMounted, not setup: an immediate watcher created in setup also runs during
    // server rendering, and `init` must only run in the browser.
    onMounted(() => {
      watch(
        () => {
          const { tokenProvider: _ignored, ...rest } = props.config;
          return configKey(rest);
        },
        run,
        { immediate: true },
      );
    });

    onBeforeUnmount(() => cancelCurrent?.());

    return () => slots.default?.();
  },
}) as unknown as DefineComponent<SecureAuthEmbedProviderProps>;
