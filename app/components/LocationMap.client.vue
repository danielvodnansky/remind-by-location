<script setup lang="ts">
import type { Circle, Map as LeafletMap, Marker } from 'leaflet'

const props = withDefaults(defineProps<{
  lat: number
  lng: number
  radiusM: number
  label?: string
  interactive?: boolean
}>(), {
  label: '',
  interactive: true,
})

const emit = defineEmits<{
  'update:lat': [value: number]
  'update:lng': [value: number]
}>()

const root = ref<HTMLElement | null>(null)
let map: LeafletMap | null = null
let marker: Marker | null = null
let circle: Circle | null = null

onMounted(async () => {
  const leaflet = await import('leaflet')
  const icon = leaflet.icon({
    iconUrl: '/leaflet/marker-icon.png',
    iconRetinaUrl: '/leaflet/marker-icon-2x.png',
    shadowUrl: '/leaflet/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
  })
  if (!root.value) return
  map = leaflet.map(root.value, { zoomControl: false }).setView([props.lat, props.lng], 15)
  leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap',
    maxZoom: 19,
  }).addTo(map)
  marker = leaflet.marker([props.lat, props.lng], { icon }).addTo(map)
  circle = leaflet.circle([props.lat, props.lng], {
    radius: props.radiusM,
    color: '#2EE6D6',
    fillColor: '#2EE6D6',
    fillOpacity: 0.18,
  }).addTo(map)
  if (props.label) marker.bindTooltip(props.label, { permanent: true, direction: 'top' })
  if (props.interactive) {
    map.on('click', (event) => {
      emit('update:lat', event.latlng.lat)
      emit('update:lng', event.latlng.lng)
    })
  }
  setTimeout(() => map?.invalidateSize(), 50)
})

watch(() => [props.lat, props.lng, props.radiusM, props.label] as const, () => {
  if (!map || !marker || !circle) return
  marker.setLatLng([props.lat, props.lng])
  circle.setLatLng([props.lat, props.lng])
  circle.setRadius(props.radiusM)
  map.panTo([props.lat, props.lng])
  if (props.label) marker.bindTooltip(props.label, { permanent: true, direction: 'top' })
})

onBeforeUnmount(() => {
  map?.remove()
  map = null
})
</script>

<template>
  <div ref="root" class="map-frame" :class="{ tall: interactive }" />
</template>
