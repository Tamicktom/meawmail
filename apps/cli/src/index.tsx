#!/usr/bin/env bun
//* Libraries imports
import React from "react";
import { render, Text, Box } from "ink";

function Cli(): React.ReactElement {
  return (
    <Box flexDirection="column" paddingX={1} paddingY={1}>
      <Text bold>Meawmail CLI</Text>
      <Text>Scaffold ready. Commands will wrap @meawmail/sdk.</Text>
    </Box>
  );
}

render(<Cli />);
