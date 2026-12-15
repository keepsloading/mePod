import { motion } from "motion/react";
import styled from "styled-components";
import { Unit } from "@/utils/constants";
import { APP_URL } from "@/utils/constants/api";
import { useSettings } from "@/hooks";

const Container = styled(motion.div)`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: white;
  background: linear-gradient(180deg, #b1b5c0 0%, #686e7a 100%);
`;

const Image = styled.img`
  height: 7.5em;
  width: 7.5em;
  object-fit: contain;
  border-radius: 18px;
  flex-shrink: 0;
  margin: ${Unit.XS} ${Unit.XS} 4px;
`;

const Text = styled.h3`
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display",
    "Helvetica Neue", Helvetica, Arial, sans-serif;
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -0.025em;
  line-height: 1.1;
  color: rgba(255, 255, 255, 0.78);
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.18);
`;

const SettingsPreview = () => {
  const { deviceName } = useSettings();

  return (
    <Container>
      <Image alt={deviceName} src={`${APP_URL}/mepod-logo.png`} />
      <Text>{deviceName}</Text>
    </Container>
  );
};

export default SettingsPreview;
