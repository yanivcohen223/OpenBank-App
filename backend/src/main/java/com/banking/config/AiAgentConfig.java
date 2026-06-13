package com.banking.config;

import com.banking.service.InvestmentAdvisor;
import com.banking.service.InvestmentTools;
import com.banking.service.SwitchableChatLanguageModel;
import dev.langchain4j.memory.chat.MessageWindowChatMemory;
import dev.langchain4j.model.chat.ChatLanguageModel;
import dev.langchain4j.model.openai.OpenAiChatModel;
import dev.langchain4j.model.googleai.GoogleAiGeminiChatModel;
import dev.langchain4j.service.AiServices;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Wires the LangChain4j beans: a runtime-switchable OpenAI/Gemini chat model
 * and the InvestmentAdvisor AI service with its tools and rolling chat memory.
 */
@Configuration
public class AiAgentConfig {

        private static final Logger log = LoggerFactory.getLogger(AiAgentConfig.class);

        @Value("${langchain4j.openai.api-key}")
        private String openAiApiKey;

        @Value("${langchain4j.googleai.gemini.api-key}")
        private String geminiApiKey;

        @Value("${ai.provider:gemini}")
        private String initialProvider;

        @jakarta.annotation.PostConstruct
        public void logApiKeyStatus() {
                log.info("AI provider: {}", initialProvider);
        }

        @Bean
        public SwitchableChatLanguageModel switchableChatLanguageModel() {
                ChatLanguageModel openAi = OpenAiChatModel.builder()
                                .apiKey(openAiApiKey.trim())
                                .modelName("gpt-3.5-turbo")
                                .build();

                ChatLanguageModel gemini = GoogleAiGeminiChatModel.builder()
                                .apiKey(geminiApiKey.trim())
                                .modelName("gemini-2.5-flash")
                                .build();

                return new SwitchableChatLanguageModel(openAi, gemini, initialProvider);
        }

        @Bean
        public InvestmentAdvisor investmentAdvisor(SwitchableChatLanguageModel chatLanguageModel,
                        InvestmentTools investmentTools) {
                return AiServices.builder(InvestmentAdvisor.class)
                                .chatLanguageModel(chatLanguageModel)
                                .chatMemory(MessageWindowChatMemory.withMaxMessages(10))
                                .tools(investmentTools)
                                .build();
        }
}
