<script setup>
import { computed } from 'vue'

const emit = defineEmits(['click'])

const props = defineProps({
  name: String,
  size: {
    type: Number,
    default: 16,
  },
  color: {
    type: String,
    default: '#333',
  },
  rotate: {
    type: Number,
    default: 0,
  },
  spin: {
    type: Boolean,
    default: false,
  },
  flip: {
    type: String,
    default: '',
  },
})

const transformStyle = computed(() => {
  const t = []
  if (props.rotate) t.push(`rotate(${props.rotate}deg)`)
  if (props.flip === 'horizontal') t.push('scaleX(-1)')
  if (props.flip === 'vertical') t.push('scaleY(-1)')
  return t.length ? t.join(' ') : undefined
})

function onTap(e) {
  emit('click', e)
}
</script>

<template>
  <text
    :class="['app-icon', name, spin ? 'icon-spin' : '']"
    :style="{
      fontSize: `${size}px`,
      color,
      transform: transformStyle,
      display: 'inline-block',
    }"
    @tap="onTap"
  />
</template>
