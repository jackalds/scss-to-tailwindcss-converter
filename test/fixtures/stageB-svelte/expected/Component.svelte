<script>
  let isActive = true;
  let extra = "foo";
</script>

<div>
  <button class="text-red-500 p-2">Click</button>
  <span class="widget {extra}">Widget</span>
  <span class:active={isActive}>Toggle</span>
</div>
