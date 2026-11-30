<script setup>
const props = defineProps({
  render: {
    type: Function,
    required: true
  }
})
</script>

<template>
  <component :is="() => props.render()" />
</template>
