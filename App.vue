<script setup>
import { onLaunch } from '@dcloudio/uni-app'
import { useSessionStore } from './stores/session'

const session = useSessionStore()
onLaunch(() => session.restore())
</script>

<style src="./styles/main.css"></style>
