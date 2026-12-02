<template>
  <section class="nccf-masthead" aria-label="NOAA NESDIS">
    <a href="https://www.noaa.gov/" class="nccf-masthead-emblem">
      <img :src="emblem" alt="NOAA" width="64" height="64">
    </a>
    <div class="nccf-masthead-text">
      <a href="https://www.nesdis.noaa.gov/" class="nccf-masthead-name">
        National Environmental Satellite, Data, and Information Service
      </a>
      <a href="https://www.commerce.gov/" class="nccf-masthead-department">Department of Commerce</a>
    </div>
    <!-- PROTOTYPE: entry to the self-service pages, see nccf/selfservice/README.md -->
    <router-link to="/self-service" class="btn btn-outline-primary nccf-masthead-selfservice">
      Self-Service <span class="badge text-bg-warning">Prototype</span>
    </router-link>
  </section>
</template>

<script>
import { defineComponent } from 'vue';
import emblem from '../media/noaa-emblem.svg';

export default defineComponent({
  name: 'NoaaMasthead',
  data() {
    return {
      emblem
    };
  }
});
</script>

<style lang="scss">
.nccf-masthead a.nccf-masthead-selfservice {
  margin-left: auto;
  white-space: nowrap;
  color: var(--bs-primary);
  font-weight: 600;

  &:hover {
    color: #fff;
    text-decoration: none;
  }
}
</style>
